-- Kora Appliances: Supabase PostgreSQL Initial Schema
-- Run inside the Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists "pgcrypto";

-- 1. Profiles & 2. User Roles (RBAC)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  unique(user_id, role)
);

-- 3. Categories & 4. Products
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  singular_name text not null,
  description text not null default '',
  category_group text not null check (category_group in ('refrigeration', 'cooking', 'small')),
  image_url text,
  sort_order integer not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  category_group text not null unique check (category_group in ('refrigeration', 'cooking', 'small')),
  title text not null,
  subtitle text not null default '',
  badge_text text not null default '',
  discount_percent numeric(5,2) check (discount_percent is null or (discount_percent >= 0 and discount_percent <= 90)),
  is_active boolean not null default false,
  cta_label text not null default 'Explore',
  cta_href text not null default '/shop',
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id),
  promotion_id uuid references public.promotions(id) on delete set null,
  slug text not null unique,
  name text not null,
  price_pkr numeric(12,2) not null check (price_pkr >= 0),
  short_description text not null default '',
  description text not null default '',
  specifications jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color_name text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  sku text not null unique,
  price_override_pkr numeric(12,2) check (price_override_pkr is null or price_override_pkr >= 0),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references public.product_variants(id) on delete cascade,
  stock_qty integer not null default 0 check (stock_qty >= 0),
  stock_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Delivery Hierarchy (Provinces -> Cities -> Zones -> Rates)
create table if not exists public.provinces (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_enabled boolean not null default true
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  province_id uuid not null references public.provinces(id) on delete cascade,
  name text not null,
  is_enabled boolean not null default true,
  unique(province_id, name)
);

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id) on delete cascade,
  area_name text not null,
  estimated_days text not null default '',
  requires_manual_approval boolean not null default true,
  is_enabled boolean not null default true
);

create table if not exists public.delivery_rates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null unique references public.delivery_zones(id) on delete cascade,
  rate_pkr numeric(12,2) check (rate_pkr is null or rate_pkr >= 0),
  special_note text not null default '',
  is_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Saved Customer Addresses
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  full_name text not null,
  phone text not null,
  province_id uuid references public.provinces(id),
  city_id uuid references public.cities(id),
  zone_id uuid references public.delivery_zones(id),
  complete_address text not null,
  postal_code text not null default '',
  created_at timestamptz not null default now()
);

-- Carts & Wishlists
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid not null references public.product_variants(id),
  quantity integer not null check (quantity > 0),
  unique(cart_id, variant_id)
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  unique(wishlist_id, product_id)
);

-- Tax & Store Settings
create table if not exists public.tax_settings (
  id uuid primary key default gen_random_uuid(),
  rate_percent numeric(5,2) not null default 9.00 check (rate_percent >= 0 and rate_percent <= 50),
  include_delivery_in_tax boolean not null default false,
  label text not null default 'Tax (9%)',
  legal_notice text not null default 'Initial 9% tax configuration; verify applicable Pakistani tax compliance.',
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id uuid primary key default gen_random_uuid(),
  business_name text not null default 'Kora Appliances',
  tagline text not null default 'Discover premium home appliances designed for modern homes.',
  currency_code text not null default 'PKR',
  currency_symbol text not null default 'Rs',
  guest_checkout_enabled boolean not null default true,
  payment_methods jsonb not null default '[]'::jsonb,
  policies jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Orders, Order Item Snapshots & Payment Records
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  idempotency_key text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  province_name text not null,
  city_name text not null,
  area_name text not null,
  complete_address text not null,
  postal_code text not null default '',
  product_subtotal_pkr numeric(12,2) not null,
  delivery_charge_pkr numeric(12,2) not null,
  taxable_subtotal_pkr numeric(12,2) not null,
  tax_rate_percent numeric(5,2) not null,
  tax_amount_pkr numeric(12,2) not null,
  total_payable_pkr numeric(12,2) not null,
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Processing','Dispatched','Delivered','Cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid not null references public.product_variants(id),
  product_name_snapshot text not null,
  color_name_snapshot text not null,
  sku_snapshot text not null,
  unit_price_pkr numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  line_subtotal_pkr numeric(12,2) not null
);

create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null check (method in ('cod','bank_transfer','online_payment','card')),
  status text not null default 'pending' check (status in ('pending','awaiting_verification','paid','cod_due','failed')),
  reference_code text,
  amount_pkr numeric(12,2) not null,
  created_at timestamptz not null default now()
);

-- Newsletter
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent_given boolean not null default false,
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')),
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

-- Indexes
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_cities_province on public.cities(province_id);
create index if not exists idx_zones_city on public.delivery_zones(city_id);

-- Initial 12-Product PKR Catalogue Seed (verify stock & delivery rates in Admin before launch)
insert into public.tax_settings (rate_percent, include_delivery_in_tax, label)
values (9.00, false, 'Tax (9%)')
on conflict do nothing;
