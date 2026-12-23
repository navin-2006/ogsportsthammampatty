-- OG SPORTS Complete Admin Panel, GPay UPI Verification, Notifications, Settings & Admin OTP Migration
-- Safe to run on top of 001_initial_schema.sql and 002_reviews.sql (or standalone).

create extension if not exists pgcrypto;

-- Ensure core tables exist if running standalone on a fresh Supabase project
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'owner')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "Users can view own profile or owner views all" on public.profiles;
create policy "Users can view own profile or owner views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_owner());

drop policy if exists "Users can update own non-role profile fields" on public.profiles;
create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- CATEGORIES (with unlimited categories & image support)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  group_type text not null default 'sports_games' check (group_type in ('sports_games', 'sports_wear', 'customized_jerseys')),
  description text not null default '',
  image_url text,
  is_enquiry_only boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories for select using (true);

drop policy if exists "Owner can manage categories" on public.categories;
create policy "Owner can manage categories" on public.categories for all
  using (public.is_owner()) with check (public.is_owner());

-- PRODUCTS (with offer_price + max 50 per category trigger)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null default '',
  base_price numeric(10,2) not null check (base_price >= 0),
  offer_price numeric(10,2) check (offer_price is null or offer_price >= 0),
  images text[] not null default '{}',
  badge text not null default 'none' check (badge in ('trending', 'new_arrival', 'best_seller', 'none')),
  is_trophy boolean not null default false,
  trophy_unit text not null default 'inches' check (trophy_unit in ('cm', 'inches')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists offer_price numeric(10,2);
alter table public.products enable row level security;

create or replace function public.enforce_max_50_products_per_category()
returns trigger
language plpgsql
as $$
declare
  product_count integer;
begin
  select count(*)
  into product_count
  from public.products
  where category_id = new.category_id
    and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if product_count >= 50 then
    raise exception 'Category product limit reached: maximum 50 products allowed per category.';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_max_50_products on public.products;
create trigger trg_enforce_max_50_products
  before insert or update of category_id on public.products
  for each row execute function public.enforce_max_50_products_per_category();

drop policy if exists "Public can read active products or owner reads all" on public.products;
create policy "Public can read active products or owner reads all"
  on public.products for select
  using (is_active = true or public.is_owner());

drop policy if exists "Owner can manage products" on public.products;
create policy "Owner can manage products"
  on public.products for all
  using (public.is_owner()) with check (public.is_owner());

-- PRODUCT VARIANTS (per-size stock, price, optional offer_price)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size_label text not null,
  variant_name text not null default '',
  height_value numeric(6,2),
  height_unit text check (height_unit in ('cm', 'inches')),
  price numeric(10,2) not null check (price >= 0),
  offer_price numeric(10,2) check (offer_price is null or offer_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  sku text,
  created_at timestamptz not null default now()
);

alter table public.product_variants add column if not exists offer_price numeric(10,2);

create unique index if not exists idx_unique_product_variant
  on public.product_variants (product_id, size_label, variant_name);

alter table public.product_variants enable row level security;

drop policy if exists "Public can read variants of active products or owner reads all" on public.product_variants;
create policy "Public can read variants of active products or owner reads all"
  on public.product_variants for select
  using (
    public.is_owner()
    or exists (select 1 from public.products p where p.id = product_id and p.is_active = true)
  );

drop policy if exists "Owner can manage variants" on public.product_variants;
create policy "Owner can manage variants"
  on public.product_variants for all
  using (public.is_owner()) with check (public.is_owner());

-- CUSTOMER ADDRESSES & CART ITEMS
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text default '',
  city text not null,
  district text not null default 'Salem',
  state text not null default 'Tamil Nadu',
  pincode text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_addresses enable row level security;

drop policy if exists "Users manage own addresses" on public.customer_addresses;
create policy "Users manage own addresses" on public.customer_addresses for all
  using (auth.uid() = user_id or public.is_owner())
  with check (auth.uid() = user_id);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (user_id, variant_id)
);

alter table public.cart_items enable row level security;

drop policy if exists "Users manage own cart items" on public.cart_items;
create policy "Users manage own cart items" on public.cart_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- OFFERS
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  discount_type text not null check (discount_type in ('percentage', 'flat')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_amount numeric(10,2) not null default 0,
  is_active boolean not null default true,
  valid_until timestamptz,
  created_at timestamptz not null default now()
);

alter table public.offers enable row level security;

drop policy if exists "Public can view active offers or owner views all" on public.offers;
create policy "Public can view active offers or owner views all"
  on public.offers for select using (is_active = true or public.is_owner());

drop policy if exists "Owner manages offers" on public.offers;
create policy "Owner manages offers"
  on public.offers for all using (public.is_owner()) with check (public.is_owner());

-- ORDERS & ORDER ITEMS (supports GPay UPI Manual Verification + Exact 8 Tracking Statuses)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  shipping_address jsonb not null,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  discount_amount numeric(10,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(10,2) not null check (total_amount >= 0),
  offer_code text,
  payment_method text not null default 'gpay_upi',
  upi_reference_number text,
  payment_verified_at timestamptz,
  payment_rejection_reason text,
  status text not null default 'Order Placed',
  payment_status text not null default 'pending',
  razorpay_order_id text,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders add column if not exists payment_method text not null default 'gpay_upi';
alter table public.orders add column if not exists upi_reference_number text;
alter table public.orders add column if not exists payment_verified_at timestamptz;
alter table public.orders add column if not exists payment_rejection_reason text;

-- Drop legacy status/payment_status check constraints if present and replace with updated statuses
do $$
declare
  c_name text;
begin
  for c_name in
    select conname from pg_constraint
    where conrelid = 'public.orders'::regclass and contype = 'c'
      and (conname like '%status%')
  loop
    execute format('alter table public.orders drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.orders
  add constraint orders_status_check check (
    status in (
      'Order Placed',
      'Payment Pending',
      'Payment Confirmed',
      'Processing',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled'
    )
  );

alter table public.orders
  add constraint orders_payment_status_check check (
    payment_status in ('pending', 'verification_pending', 'verified', 'rejected', 'failed', 'refunded')
  );

alter table public.orders enable row level security;

drop policy if exists "Users can view own orders or owner views all" on public.orders;
create policy "Users can view own orders or owner views all"
  on public.orders for select
  using (auth.uid() = user_id or public.is_owner());

drop policy if exists "Owner can update orders" on public.orders;
create policy "Owner can update orders"
  on public.orders for update
  using (public.is_owner()) with check (public.is_owner());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size_label text not null,
  variant_name text not null default '',
  unit_price numeric(10,2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(10,2) not null
);

alter table public.order_items enable row level security;

drop policy if exists "Users can view own order items or owner views all" on public.order_items;
create policy "Users can view own order items or owner views all"
  on public.order_items for select
  using (
    public.is_owner()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

-- SECURE BACKEND RPC: Submit GPay UPI Order (Authoritative Prices & Stock Check, NEVER auto-confirms payment!)
create or replace function public.submit_upi_order(
  p_address_id uuid,
  p_upi_reference text,
  p_offer_code text default null,
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_address jsonb;
  v_item jsonb;
  v_variant record;
  v_qty integer;
  v_unit_price numeric(10,2);
  v_line_total numeric(10,2);
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_applied_code text := null;
  v_offer record;
  v_total numeric(10,2);
  v_order_number text;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required to place order.';
  end if;

  if p_upi_reference is null or char_length(trim(p_upi_reference)) < 6 then
    raise exception 'Please enter a valid UPI transaction reference number (at least 6 characters).';
  end if;

  select to_jsonb(ca.*)
  into v_address
  from public.customer_addresses ca
  where ca.id = p_address_id and ca.user_id = v_user_id;

  if v_address is null then
    raise exception 'Invalid delivery address selected.';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Invalid item quantity.';
    end if;

    select pv.id, pv.product_id, pv.size_label, pv.variant_name, pv.price, pv.offer_price, pv.stock,
           p.name as product_name, p.offer_price as prod_offer_price, p.is_active
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item ->> 'variant_id')::uuid;

    if v_variant.id is null or not v_variant.is_active then
      raise exception 'Selected product is unavailable.';
    end if;

    if v_variant.stock < v_qty then
      raise exception 'Insufficient stock for % (%). Available: %', v_variant.product_name, v_variant.size_label, v_variant.stock;
    end if;

    v_unit_price := coalesce(nullif(v_variant.offer_price, 0), v_variant.price);
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  end loop;

  if p_offer_code is not null and char_length(trim(p_offer_code)) > 0 then
    select * into v_offer
    from public.offers
    where code = upper(trim(p_offer_code))
      and is_active = true
      and (valid_until is null or valid_until > now());

    if v_offer.id is not null and v_subtotal >= coalesce(v_offer.min_order_amount, 0) then
      v_applied_code := v_offer.code;
      if v_offer.discount_type = 'percentage' then
        v_discount := round((v_subtotal * v_offer.discount_value) / 100.0, 2);
      else
        v_discount := v_offer.discount_value;
      end if;
      v_discount := least(v_discount, v_subtotal);
    end if;
  end if;

  v_total := greatest(1, v_subtotal - v_discount);
  v_order_number := 'OG-' || to_char(now(), 'YYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0');

  insert into public.orders (
    order_number,
    user_id,
    shipping_address,
    subtotal,
    discount_amount,
    total_amount,
    offer_code,
    payment_method,
    upi_reference_number,
    status,
    payment_status
  ) values (
    v_order_number,
    v_user_id,
    v_address,
    v_subtotal,
    v_discount,
    v_total,
    v_applied_code,
    'gpay_upi',
    trim(p_upi_reference),
    'Payment Pending',
    'verification_pending'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    select pv.id, pv.product_id, pv.size_label, pv.variant_name, pv.price, pv.offer_price, p.name as product_name
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item ->> 'variant_id')::uuid;

    v_unit_price := coalesce(nullif(v_variant.offer_price, 0), v_variant.price);
    v_line_total := v_unit_price * v_qty;

    insert into public.order_items (
      order_id, product_id, variant_id, product_name, size_label, variant_name, unit_price, quantity, line_total
    ) values (
      v_order_id, v_variant.product_id, v_variant.id, v_variant.product_name, v_variant.size_label,
      coalesce(v_variant.variant_name, ''), v_unit_price, v_qty, v_line_total
    );
  end loop;

  delete from public.cart_items where user_id = v_user_id;

  insert into public.admin_activity_logs (actor_id, action_type, summary, metadata)
  values (
    v_user_id,
    'order_placed',
    'New UPI order ' || v_order_number || ' submitted for payment verification',
    jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'upi_ref', trim(p_upi_reference))
  );

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total,
    'status', 'Payment Pending',
    'payment_status', 'verification_pending'
  );
end;
$$;

-- CUSTOMER NOTIFICATIONS
create table if not exists public.customer_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'order_update',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_notifications enable row level security;

drop policy if exists "Customers view and mark own notifications" on public.customer_notifications;
create policy "Customers view and mark own notifications"
  on public.customer_notifications for select
  using (auth.uid() = user_id or public.is_owner());

drop policy if exists "Customers can mark own notifications read" on public.customer_notifications;
create policy "Customers can mark own notifications read"
  on public.customer_notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Owner can insert notifications" on public.customer_notifications;
create policy "Owner can insert notifications"
  on public.customer_notifications for insert
  with check (public.is_owner());

-- OWNER-ONLY RPC: Approve or Reject GPay UPI Payment + Auto-Decrement Stock + Notify Customer
create or replace function public.admin_verify_upi_payment(
  p_order_id uuid,
  p_approve boolean,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
begin
  if not public.is_owner() then
    raise exception 'Only the authorized store owner can verify payments.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null then
    raise exception 'Order not found.';
  end if;

  if p_approve then
    if v_order.payment_status <> 'verified' then
      for v_item in select * from public.order_items where order_id = p_order_id
      loop
        if v_item.variant_id is not null then
          update public.product_variants
          set stock = greatest(0, stock - v_item.quantity)
          where id = v_item.variant_id;
        end if;
      end loop;
    end if;

    update public.orders
    set status = 'Payment Confirmed',
        payment_status = 'verified',
        payment_verified_at = now(),
        payment_rejection_reason = null,
        updated_at = now()
    where id = p_order_id;

    insert into public.customer_notifications (user_id, order_id, title, message, type)
    values (
      v_order.user_id,
      v_order.id,
      'Payment Confirmed — ' || v_order.order_number,
      'Your Google Pay UPI payment (Ref: ' || coalesce(v_order.upi_reference_number, 'N/A') || ') has been verified and approved by OG SPORTS.',
      'payment_approved'
    );

    insert into public.admin_activity_logs (actor_id, action_type, summary, metadata)
    values (
      auth.uid(),
      'payment_approved',
      'Approved payment for order ' || v_order.order_number,
      jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number)
    );
  else
    update public.orders
    set status = 'Cancelled',
        payment_status = 'rejected',
        payment_rejection_reason = coalesce(nullif(trim(p_rejection_reason), ''), 'UPI payment could not be verified in store bank account.'),
        updated_at = now()
    where id = p_order_id;

    insert into public.customer_notifications (user_id, order_id, title, message, type)
    values (
      v_order.user_id,
      v_order.id,
      'Payment Verification Rejected — ' || v_order.order_number,
      coalesce(nullif(trim(p_rejection_reason), ''), 'Your UPI transaction reference could not be verified. Please contact OG SPORTS at 6381399295.'),
      'payment_rejected'
    );

    insert into public.admin_activity_logs (actor_id, action_type, summary, metadata)
    values (
      auth.uid(),
      'payment_rejected',
      'Rejected payment for order ' || v_order.order_number,
      jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number)
    );
  end if;

  return jsonb_build_object('success', true, 'order_id', p_order_id, 'approved', p_approve);
end;
$$;

-- WEBSITE SETTINGS (Single row configuration managed by Owner)
create table if not exists public.website_settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'OG SPORTS',
  tagline text not null default 'PLAY • WEAR • WIN',
  logo_url text default '',
  phone text not null default '6381399295',
  owner_mobile text not null default '6381399295',
  email text not null default '',
  address text not null default 'Thuraiyur Main Road, Thammampatti, Salem District.',
  upi_id text not null default '6381399295@okicici',
  instagram_url text default '',
  facebook_url text default '',
  youtube_url text default '',
  whatsapp_number text not null default '916381399295',
  updated_at timestamptz not null default now()
);

alter table public.website_settings enable row level security;

drop policy if exists "Public can read website settings" on public.website_settings;
create policy "Public can read website settings"
  on public.website_settings for select using (true);

drop policy if exists "Owner can update website settings" on public.website_settings;
create policy "Owner can update website settings"
  on public.website_settings for all
  using (public.is_owner()) with check (public.is_owner());

insert into public.website_settings (id) values (1) on conflict (id) do nothing;

-- HOMEPAGE BANNERS
create table if not exists public.homepage_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  cta_text text not null default 'Shop Now',
  cta_link text not null default '/shop',
  image_url text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.homepage_banners enable row level security;

drop policy if exists "Public can read active banners or owner reads all" on public.homepage_banners;
create policy "Public can read active banners or owner reads all"
  on public.homepage_banners for select using (is_active = true or public.is_owner());

drop policy if exists "Owner manages banners" on public.homepage_banners;
create policy "Owner manages banners"
  on public.homepage_banners for all using (public.is_owner()) with check (public.is_owner());

-- JERSEY & SUPPORT ENQUIRIES
create table if not exists public.jersey_enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  phone text not null,
  team_name text not null,
  quantity integer not null check (quantity > 0),
  preferred_sizes text not null,
  design_preferences text not null,
  message text default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'in_production', 'completed', 'closed')),
  owner_notes text default '',
  created_at timestamptz not null default now()
);

alter table public.jersey_enquiries enable row level security;

drop policy if exists "Anyone can submit a jersey enquiry" on public.jersey_enquiries;
create policy "Anyone can submit a jersey enquiry" on public.jersey_enquiries for insert with check (true);

drop policy if exists "Owner or submitting customer can view jersey enquiries" on public.jersey_enquiries;
create policy "Owner or submitting customer can view jersey enquiries" on public.jersey_enquiries for select
  using (public.is_owner() or (auth.uid() is not null and auth.uid() = user_id));

drop policy if exists "Owner can update jersey enquiries" on public.jersey_enquiries;
create policy "Owner can update jersey enquiries" on public.jersey_enquiries for update
  using (public.is_owner()) with check (public.is_owner());

create table if not exists public.customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  email text default '',
  order_number text default '',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.customer_enquiries enable row level security;

drop policy if exists "Anyone can submit a support enquiry" on public.customer_enquiries;
create policy "Anyone can submit a support enquiry" on public.customer_enquiries for insert with check (true);

drop policy if exists "Owner or submitting user can view support enquiries" on public.customer_enquiries;
create policy "Owner or submitting user can view support enquiries" on public.customer_enquiries for select
  using (public.is_owner() or (auth.uid() is not null and auth.uid() = user_id));

drop policy if exists "Owner can update support enquiries" on public.customer_enquiries;
create policy "Owner can update support enquiries" on public.customer_enquiries for update
  using (public.is_owner()) with check (public.is_owner());

-- ADMIN MOBILE OTP TABLES & LOGIN / ACTIVITY AUDIT LOGS (Server-only access via Edge Functions / Owner)
create table if not exists public.admin_otp_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mobile_number text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.admin_otp_codes enable row level security;
-- No public/client policies on admin_otp_codes: ONLY service_role Edge Function reads/writes OTP hashes!

create table if not exists public.admin_otp_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_token text not null unique,
  expires_at timestamptz not null,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.admin_otp_sessions enable row level security;
-- Managed exclusively via Edge Function service_role

create table if not exists public.admin_login_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text,
  event_type text not null,
  ip_address text default '',
  details text default '',
  created_at timestamptz not null default now()
);

alter table public.admin_login_logs enable row level security;

drop policy if exists "Owner can read admin login logs" on public.admin_login_logs;
create policy "Owner can read admin login logs"
  on public.admin_login_logs for select
  using (public.is_owner());

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action_type text not null,
  summary text not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "Owner can read and insert activity logs" on public.admin_activity_logs;
create policy "Owner can read and insert activity logs"
  on public.admin_activity_logs for select
  using (public.is_owner());

drop policy if exists "Owner can insert activity logs" on public.admin_activity_logs;
create policy "Owner can insert activity logs"
  on public.admin_activity_logs for insert
  with check (public.is_owner());

-- STORAGE BUCKET
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for product images" on storage.objects;
create policy "Public read access for product images"
  on storage.objects for select using (bucket_id = 'product-images');

drop policy if exists "Owner upload access for product images" on storage.objects;
create policy "Owner upload access for product images"
  on storage.objects for insert with check (bucket_id = 'product-images' and public.is_owner());

drop policy if exists "Owner update/delete access for product images" on storage.objects;
create policy "Owner update/delete access for product images"
  on storage.objects for delete using (bucket_id = 'product-images' and public.is_owner());

-- SEED BASE CATEGORIES IF EMPTY
insert into public.categories (name, slug, group_type, description, is_enquiry_only, sort_order)
values
  ('Cricket', 'cricket', 'sports_games', 'Bats, balls, pads, gloves, stumps and match kits.', false, 1),
  ('Badminton', 'badminton', 'sports_games', 'Carbon rackets, shuttlecocks, grips and court bags.', false, 2),
  ('Volleyball', 'volleyball', 'sports_games', 'Match volleyballs, nets, knee pads and training gear.', false, 3),
  ('Football', 'football', 'sports_games', 'Match footballs, shin guards, boots and training cones.', false, 4),
  ('Basketball', 'basketball', 'sports_games', 'Indoor/outdoor basketballs, hoops and court gear.', false, 5),
  ('Carrom', 'carrom', 'sports_games', 'Tournament carrom boards, coins, strikers and powder.', false, 6),
  ('Other Sports & Games', 'other-sports-games', 'sports_games', 'Table tennis, fitness accessories, chess and indoor games.', false, 7),
  ('Trophies & Cups', 'trophies-cups', 'sports_games', 'Championship cups, medals and awards in custom heights.', false, 8),
  ('Sports Wear', 'sports-wear', 'sports_wear', 'Performance T-shirts, shorts, track pants and activewear.', false, 9),
  ('Customized Jerseys', 'customized-jerseys', 'customized_jerseys', 'Custom team kits & sublimated jerseys via callback enquiry.', true, 10)
on conflict (slug) do nothing;
