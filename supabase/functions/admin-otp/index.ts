import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OTP_EXPIRY_SECONDS = 300; // 5 minutes
const RESEND_COOLDOWN_SECONDS = 60; // Rate limit: 1 OTP per 60s
const MAX_OTP_ATTEMPTS = 5;

async function hashValue(secret: string, value: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${secret}:${value}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

async function dispatchSmsOtp(mobile: string, otp: string): Promise<{ provider: string }> {
  // 1. Twilio SMS if configured
  const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const twilioToken = Deno.env.get('TWILIO_AUTH_TOKEN');
  const twilioFrom = Deno.env.get('TWILIO_FROM_NUMBER');

  if (twilioSid && twilioToken && twilioFrom) {
    const toNumber = mobile.startsWith('+') ? mobile : `+91${mobile}`;
    const body = new URLSearchParams({
      To: toNumber,
      From: twilioFrom,
      Body: `Your OG SPORTS Admin Login OTP is ${otp}. Valid for 5 minutes. Do not share this code.`,
    });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Twilio SMS failed: ${txt}`);
    }
    return { provider: 'twilio' };
  }

  // 2. Fast2SMS (India) if configured
  const fast2SmsKey = Deno.env.get('FAST2SMS_API_KEY');
  if (fast2SmsKey) {
    const cleanPhone = mobile.replace(/\D/g, '').slice(-10);
    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: fast2SmsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: 'q',
        message: `Your OG SPORTS Admin OTP is ${otp}. Valid for 5 minutes.`,
        language: 'english',
        flash: 0,
        numbers: cleanPhone,
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Fast2SMS failed: ${txt}`);
    }
    return { provider: 'fast2sms' };
  }

  throw new Error(
    'No SMS gateway configured on Supabase Edge Function secrets (set FAST2SMS_API_KEY or TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER).'
  );
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const otpSecret = Deno.env.get('ADMIN_OTP_SECRET') || serviceKey;

  const adminClient = createClient(supabaseUrl, serviceKey);
  const ipAddress = req.headers.get('x-forwarded-for') || '';

  try {
    const payload = await req.json();
    const { action } = payload;

    // Log failed credential attempt before any session exists
    if (action === 'log_failed_credentials') {
      await adminClient.from('admin_login_logs').insert({
        email: String(payload.email || ''),
        event_type: 'failed_credentials',
        ip_address: ipAddress,
        details: String(payload.reason || 'Invalid email or password'),
      });
      return new Response(JSON.stringify({ logged: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // All remaining actions require a valid authenticated owner JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const user = userData.user;
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role !== 'owner') {
      await adminClient.from('admin_login_logs').insert({
        user_id: user.id,
        email: user.email,
        event_type: 'unauthorized_role',
        ip_address: ipAddress,
        details: 'Non-owner account attempted admin OTP access',
      });
      return new Response(JSON.stringify({ error: 'Access denied: Owner role required.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Read owner registered mobile number from secure website_settings (fixed default 6381399295)
    const { data: settings } = await adminClient
      .from('website_settings')
      .select('owner_mobile')
      .eq('id', 1)
      .maybeSingle();

    const ownerMobile = String(settings?.owner_mobile || '6381399295').trim();
    const maskedPhone = `******${ownerMobile.slice(-4)}`;

    if (action === 'send') {
      // Rate limiting check
      const { data: latestOtp } = await adminClient
        .from('admin_otp_codes')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestOtp?.created_at) {
        const elapsedSec = Math.floor((Date.now() - new Date(latestOtp.created_at).getTime()) / 1000);
        if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
          return new Response(
            JSON.stringify({
              error: `Please wait ${RESEND_COOLDOWN_SECONDS - elapsedSec}s before requesting a new OTP.`,
              retry_after_seconds: RESEND_COOLDOWN_SECONDS - elapsedSec,
            }),
            { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Invalidate any previous unused OTPs
      await adminClient
        .from('admin_otp_codes')
        .update({ used: true })
        .eq('user_id', user.id)
        .eq('used', false);

      const otp = generateSixDigitOtp();
      const otpHash = await hashValue(otpSecret, otp);
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();

      await adminClient.from('admin_otp_codes').insert({
        user_id: user.id,
        mobile_number: ownerMobile,
        otp_hash: otpHash,
        expires_at: expiresAt,
        used: false,
        attempts: 0,
      });

      const smsResult = await dispatchSmsOtp(ownerMobile, otp);

      await adminClient.from('admin_login_logs').insert({
        user_id: user.id,
        email: user.email,
        event_type: 'otp_sent',
        ip_address: ipAddress,
        details: `OTP dispatched via ${smsResult.provider} to ${maskedPhone}`,
      });

      return new Response(
        JSON.stringify({
          sent: true,
          masked_phone: maskedPhone,
          expires_in_seconds: OTP_EXPIRY_SECONDS,
          cooldown_seconds: RESEND_COOLDOWN_SECONDS,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'verify') {
      const code = String(payload.otp || '').trim();
      if (!/^\d{6}$/.test(code)) {
        return new Response(JSON.stringify({ error: 'Enter a valid 6-digit OTP.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: activeOtp } = await adminClient
        .from('admin_otp_codes')
        .select('*')
        .eq('user_id', user.id)
        .eq('used', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!activeOtp) {
        return new Response(JSON.stringify({ error: 'No active OTP found. Request a new OTP.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (new Date(activeOtp.expires_at).getTime() <= Date.now()) {
        await adminClient.from('admin_otp_codes').update({ used: true }).eq('id', activeOtp.id);
        await adminClient.from('admin_login_logs').insert({
          user_id: user.id,
          email: user.email,
          event_type: 'otp_expired',
          ip_address: ipAddress,
          details: 'Admin submitted an expired OTP',
        });
        return new Response(JSON.stringify({ error: 'OTP expired. Please request a new one.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (activeOtp.attempts >= MAX_OTP_ATTEMPTS) {
        await adminClient.from('admin_otp_codes').update({ used: true }).eq('id', activeOtp.id);
        return new Response(JSON.stringify({ error: 'Too many failed attempts. Request a new OTP.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const submittedHash = await hashValue(otpSecret, code);
      if (submittedHash !== activeOtp.otp_hash) {
        const nextAttempts = activeOtp.attempts + 1;
        await adminClient
          .from('admin_otp_codes')
          .update({ attempts: nextAttempts, used: nextAttempts >= MAX_OTP_ATTEMPTS })
          .eq('id', activeOtp.id);

        await adminClient.from('admin_login_logs').insert({
          user_id: user.id,
          email: user.email,
          event_type: 'failed_otp',
          ip_address: ipAddress,
          details: `Invalid OTP attempt (${nextAttempts}/${MAX_OTP_ATTEMPTS})`,
        });

        return new Response(JSON.stringify({ error: 'Incorrect OTP code.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Single-use: mark OTP used immediately
      await adminClient.from('admin_otp_codes').update({ used: true }).eq('id', activeOtp.id);

      const sessionToken = crypto.randomUUID() + '-' + crypto.randomUUID();
      const sessionExpires = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

      await adminClient.from('admin_otp_sessions').insert({
        user_id: user.id,
        session_token: sessionToken,
        expires_at: sessionExpires,
      });

      await adminClient.from('admin_login_logs').insert({
        user_id: user.id,
        email: user.email,
        event_type: 'login_success',
        ip_address: ipAddress,
        details: `Owner verified via mobile OTP (${maskedPhone})`,
      });

      return new Response(
        JSON.stringify({
          verified: true,
          otp_session_token: sessionToken,
          expires_at: sessionExpires,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'status') {
      const token = String(payload.otp_session_token || '');
      if (!token) {
        return new Response(JSON.stringify({ verified: false }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: sessionRow } = await adminClient
        .from('admin_otp_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('session_token', token)
        .eq('revoked', false)
        .maybeSingle();

      const valid = Boolean(sessionRow && new Date(sessionRow.expires_at).getTime() > Date.now());
      return new Response(JSON.stringify({ verified: valid }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'logout') {
      const token = String(payload.otp_session_token || '');
      if (token) {
        await adminClient
          .from('admin_otp_sessions')
          .update({ revoked: true })
          .eq('user_id', user.id)
          .eq('session_token', token);
      }
      return new Response(JSON.stringify({ logged_out: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Unsupported action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Admin OTP server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
