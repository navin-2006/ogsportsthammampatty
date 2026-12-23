import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      return new Response(
        JSON.stringify({ error: 'Razorpay credentials are not configured on the server.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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
      return new Response(JSON.stringify({ error: 'Unauthorized customer session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { address_id, offer_code, items } = await req.json();
    if (!address_id || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Delivery address and cart items are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Validate shipping address ownership
    const { data: address, error: addrErr } = await adminClient
      .from('customer_addresses')
      .select('*')
      .eq('id', address_id)
      .eq('user_id', userData.user.id)
      .single();

    if (addrErr || !address) {
      return new Response(JSON.stringify({ error: 'Invalid delivery address selected.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Fetch authoritative variant prices & stock from DB
    const variantIds = items.map((i: { variant_id: string }) => i.variant_id);
    const { data: variants, error: varErr } = await adminClient
      .from('product_variants')
      .select('id, product_id, size_label, variant_name, price, stock, products(name, is_active)')
      .in('id', variantIds);

    if (varErr || !variants || variants.length !== items.length) {
      return new Response(JSON.stringify({ error: 'One or more cart items are unavailable.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let subtotal = 0;
    const orderItemsPayload: Array<Record<string, unknown>> = [];

    for (const reqItem of items) {
      const dbVar = variants.find((v: { id: string }) => v.id === reqItem.variant_id);
      if (!dbVar || !dbVar.products?.is_active) {
        return new Response(JSON.stringify({ error: 'Selected product is no longer active.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const qty = Number(reqItem.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return new Response(JSON.stringify({ error: 'Invalid item quantity.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (dbVar.stock < qty) {
        return new Response(
          JSON.stringify({
            error: `Insufficient stock for ${dbVar.products.name} (${dbVar.size_label}). Available: ${dbVar.stock}`,
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const unitPrice = Number(dbVar.price);
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      orderItemsPayload.push({
        product_id: dbVar.product_id,
        variant_id: dbVar.id,
        product_name: dbVar.products.name,
        size_label: dbVar.size_label,
        variant_name: dbVar.variant_name || '',
        unit_price: unitPrice,
        quantity: qty,
        line_total: lineTotal,
      });
    }

    // 3. Apply verified active offer discount if provided
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (offer_code && String(offer_code).trim()) {
      const codeUpper = String(offer_code).trim().toUpperCase();
      const { data: offer } = await adminClient
        .from('offers')
        .select('*')
        .eq('code', codeUpper)
        .eq('is_active', true)
        .maybeSingle();

      if (offer && subtotal >= Number(offer.min_order_amount || 0)) {
        const notExpired = !offer.valid_until || new Date(offer.valid_until) > new Date();
        if (notExpired) {
          appliedCode = offer.code;
          discountAmount =
            offer.discount_type === 'percentage'
              ? Math.round((subtotal * Number(offer.discount_value)) / 100)
              : Number(offer.discount_value);
          discountAmount = Math.min(discountAmount, subtotal);
        }
      }
    }

    const totalAmount = Math.max(1, Math.round((subtotal - discountAmount) * 100) / 100);
    const amountInPaise = Math.round(totalAmount * 100);
    const orderNumber = `OG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // 4. Create Razorpay Order securely using server-side secret
    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: orderNumber,
        notes: {
          user_id: userData.user.id,
          order_number: orderNumber,
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData.id) {
      return new Response(
        JSON.stringify({ error: rzpData?.error?.description || 'Failed to create Razorpay order.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 5. Persist pending order and order items in Supabase
    const { data: createdOrder, error: orderErr } = await adminClient
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: userData.user.id,
        shipping_address: address,
        subtotal,
        discount_amount: discountAmount,
        total_amount: totalAmount,
        offer_code: appliedCode,
        status: 'pending_payment',
        payment_status: 'pending',
        razorpay_order_id: rzpData.id,
      })
      .select()
      .single();

    if (orderErr || !createdOrder) {
      return new Response(JSON.stringify({ error: 'Could not save order record.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await adminClient
      .from('order_items')
      .insert(orderItemsPayload.map((item) => ({ ...item, order_id: createdOrder.id })));

    return new Response(
      JSON.stringify({
        order_id: createdOrder.id,
        order_number: orderNumber,
        razorpay_order_id: rzpData.id,
        amount: amountInPaise,
        currency: 'INR',
        key_id: razorpayKeyId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
