import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeySecret) {
      return new Response(JSON.stringify({ error: 'Server Razorpay secret missing.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized customer session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(JSON.stringify({ error: 'Incomplete Razorpay verification payload.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const expectedSignature = await computeHmacSha256Hex(
      razorpayKeySecret,
      `${razorpay_order_id}|${razorpay_payment_id}`
    );

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    if (expectedSignature !== razorpay_signature) {
      await adminClient
        .from('orders')
        .update({ payment_status: 'failed', updated_at: new Date().toISOString() })
        .eq('id', order_id)
        .eq('user_id', userData.user.id);

      return new Response(JSON.stringify({ error: 'Invalid payment signature. Verification failed.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: order } = await adminClient
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', order_id)
      .eq('user_id', userData.user.id)
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (!order) {
      return new Response(JSON.stringify({ error: 'Matching order not found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Decrement per-variant stock atomically if not already verified
    if (order.payment_status !== 'verified') {
      for (const item of order.order_items || []) {
        if (!item.variant_id) continue;
        const { data: variant } = await adminClient
          .from('product_variants')
          .select('stock')
          .eq('id', item.variant_id)
          .single();
        if (variant) {
          const nextStock = Math.max(0, Number(variant.stock) - Number(item.quantity));
          await adminClient
            .from('product_variants')
            .update({ stock: nextStock })
            .eq('id', item.variant_id);
        }
      }

      await adminClient
        .from('orders')
        .update({
          status: 'paid',
          payment_status: 'verified',
          razorpay_payment_id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);

      await adminClient.from('cart_items').delete().eq('user_id', userData.user.id);
    }

    return new Response(
      JSON.stringify({
        verified: true,
        order_id: order.id,
        order_number: order.order_number,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Verification error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
