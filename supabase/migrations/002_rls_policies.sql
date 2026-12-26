-- Kora Appliances: Supabase Row Level Security (RLS) Policies
-- Privileged operations (price edits, tax, delivery rates, order creation with stock deduction,
-- role assignment) must run through Netlify Functions using SUPABASE_SERVICE_ROLE_KEY.

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = uid and role = 'admin'
  );
$$;

-- Enable RLS across every table
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.provinces enable row level security;
alter table public.cities enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.delivery_rates enable row level security;
alter table public.tax_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_records enable row level security;
alter table public.promotions enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.store_settings enable row level security;

-- Public catalogue read policies
create policy "Public reads active categories" on public.categories for select using (not is_archived or public.is_admin(auth.uid()));
create policy "Public reads active products" on public.products for select using (not is_archived or public.is_admin(auth.uid()));
create policy "Public reads product images" on public.product_images for select using (true);
create policy "Public reads product variants" on public.product_variants for select using (true);
create policy "Public reads inventory" on public.inventory for select using (true);
create policy "Public reads enabled provinces" on public.provinces for select using (is_enabled or public.is_admin(auth.uid()));
create policy "Public reads enabled cities" on public.cities for select using (is_enabled or public.is_admin(auth.uid()));
create policy "Public reads enabled zones" on public.delivery_zones for select using (is_enabled or public.is_admin(auth.uid()));
create policy "Public reads delivery rates" on public.delivery_rates for select using (true);
create policy "Public reads tax settings" on public.tax_settings for select using (true);
create policy "Public reads promotions" on public.promotions for select using (true);
create policy "Public reads store settings" on public.store_settings for select using (true);

-- Customer isolation policies
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id or public.is_admin(auth.uid()));
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users view own role" on public.user_roles for select using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own cart" on public.carts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own cart items" on public.cart_items for all using (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
) with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);
create policy "Users manage own wishlist" on public.wishlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own wishlist items" on public.wishlist_items for all using (
  exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid())
) with check (
  exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid())
);

-- Orders: read-only for owning customer or admin; mutations strictly via service-role Netlify Functions
create policy "Customers read own orders" on public.orders for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "Customers read own order items" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin(auth.uid())))
);
create policy "Admins read payment records" on public.payment_records for select using (public.is_admin(auth.uid()));

-- Admin full write policies on catalogue & config
create policy "Admins manage categories" on public.categories for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage products" on public.products for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage variants" on public.product_variants for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage inventory" on public.inventory for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage delivery" on public.delivery_rates for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage tax" on public.tax_settings for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage promotions" on public.promotions for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage settings" on public.store_settings for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins manage subscribers" on public.newsletter_subscribers for select using (public.is_admin(auth.uid()));
