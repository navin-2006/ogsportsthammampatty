-- OG SPORTS Full E-Commerce Database Schema & Security Policies
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

create extension if not exists pgcrypto;

-- 1. PROFILES & OWNER AUTHORIZATION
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
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'owner'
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

create policy "Users can view own profile or owner views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_owner());

create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- 2. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  group_type text not null check (group_type in ('sports_games', 'sports_wear', 'customized_jerseys')),
  description text not null default '',
  image_url text,
  is_enquiry_only boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy "Public can read categories"
  on public.categories for select
  using (true);

create policy "Owner can manage categories"
  on public.categories for all
  using (public.is_owner())
  with check (public.is_owner());

-- 3. PRODUCTS (with strict max 50 products per category backend trigger)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null default '',
  base_price numeric(10,2) not null check (base_price >= 0),
  images text[] not null default '{}',
  badge text not null default 'none' check (badge in ('trending', 'new_arrival', 'best_seller', 'none')),
  is_trophy boolean not null default false,
  trophy_unit text not null default 'inches' check (trophy_unit in ('cm', 'inches')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

create policy "Public can read active products or owner reads all"
  on public.products for select
  using (is_active = true or public.is_owner());

create policy "Owner can manage products"
  on public.products for all
  using (public.is_owner())
  with check (public.is_owner());

-- 4. PRODUCT VARIANTS & PER-SIZE STOCK (including Trophy Cup Sizes)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size_label text not null,
  variant_name text not null default '',
  height_value numeric(6,2),
  height_unit text check (height_unit in ('cm', 'inches')),
  price numeric(10,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  sku text,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_unique_product_variant
  on public.product_variants (product_id, size_label, variant_name);

alter table public.product_variants enable row level security;

create policy "Public can read variants of active products or owner reads all"
  on public.product_variants for select
  using (
    public.is_owner()
    or exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );

create policy "Owner can manage variants"
  on public.product_variants for all
  using (public.is_owner())
  with check (public.is_owner());

-- 5. CUSTOMER ADDRESSES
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

create policy "Users manage own addresses"
  on public.customer_addresses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. SHOPPING CART ITEMS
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

create policy "Users manage own cart items"
  on public.cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. OFFERS & DISCOUNTS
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

create policy "Public can view active offers or owner views all"
  on public.offers for select
  using (is_active = true or public.is_owner());

create policy "Owner manages offers"
  on public.offers for all
  using (public.is_owner())
  with check (public.is_owner());

-- 8. ORDERS & ORDER ITEMS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  shipping_address jsonb not null,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  discount_amount numeric(10,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(10,2) not null check (total_amount >= 0),
  offer_code text,
  status text not null default 'pending_payment' check (status in ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'verified', 'failed', 'refunded')),
  razorpay_order_id text,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Users can view own orders or owner views all"
  on public.orders for select
  using (auth.uid() = user_id or public.is_owner());

create policy "Owner can update orders"
  on public.orders for update
  using (public.is_owner())
  with check (public.is_owner());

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

create policy "Users can view own order items or owner views all"
  on public.order_items for select
  using (
    public.is_owner()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- 9. CUSTOMIZED JERSEY ENQUIRIES (Request a Call Back)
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

create policy "Anyone can submit a jersey enquiry"
  on public.jersey_enquiries for insert
  with check (true);

create policy "Owner or submitting customer can view jersey enquiries"
  on public.jersey_enquiries for select
  using (public.is_owner() or (auth.uid() is not null and auth.uid() = user_id));

create policy "Owner can update jersey enquiries"
  on public.jersey_enquiries for update
  using (public.is_owner())
  with check (public.is_owner());

-- 10. CUSTOMER SUPPORT & ORDER ENQUIRIES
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

create policy "Anyone can submit a support enquiry"
  on public.customer_enquiries for insert
  with check (true);

create policy "Owner or submitting user can view support enquiries"
  on public.customer_enquiries for select
  using (public.is_owner() or (auth.uid() is not null and auth.uid() = user_id));

create policy "Owner can update support enquiries"
  on public.customer_enquiries for update
  using (public.is_owner())
  with check (public.is_owner());

-- 11. HOMEPAGE BANNERS (Owner-configurable)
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

create policy "Public can read active banners or owner reads all"
  on public.homepage_banners for select
  using (is_active = true or public.is_owner());

create policy "Owner manages banners"
  on public.homepage_banners for all
  using (public.is_owner())
  with check (public.is_owner());

-- 12. STORAGE BUCKET FOR PRODUCT & BANNER IMAGES
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read access for product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Owner upload access for product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_owner());

create policy "Owner update/delete access for product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_owner());

-- 13. SEED STRUCTURAL CATEGORIES ONLY (No invented product prices or stock)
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
