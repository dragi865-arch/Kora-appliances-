# Kora Appliances — Pakistani Home Appliances E-Commerce Platform

A modern, responsive Pakistani home-appliance e-commerce platform with 12 preloaded appliance categories, exact PKR pricing, colour variant selection tied to inventory, location-based Pakistani delivery zone validation, automatic 9% server-calculated tax, customer accounts, order tracking, newsletter consent/unsubscribe, and a protected 9-module admin dashboard.

## Preloaded Catalogue (PKR)

| Product | Price |
| --- | ---: |
| Refrigerator | Rs 200,000 |
| Freezer | Rs 250,000 |
| Water Cooler | Rs 80,000 |
| Ice Maker | Rs 50,000 |
| Stove | Rs 50,000 |
| Oven | Rs 100,000 |
| Microwave Oven | Rs 100,000 |
| Air Fryer | Rs 50,000 |
| Deep Fryer | Rs 50,000 |
| Electric Kettle | Rs 40,000 |
| Toaster | Rs 30,000 |
| Sandwich Maker | Rs 30,000 |

## Important Pre-Launch Setup Notes

- **Administrator access**: Navigate to `/admin/login`. If `ADMIN_PASSWORD` is not configured in environment variables, you will see a one-time claim form to create the first administrator account. For production deployments, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your environment secrets.
- **Stock verification**: Initial variant stock is intentionally flagged as `Pending Stock Verification`. Review and verify real stock counts in **Admin Dashboard → Products** before accepting live orders.
- **Delivery rates**: No delivery fees are invented or assumed free. Pakistani provinces, cities, and zones are preloaded with unset (`null`) fees so checkout blocks confirmation until you enter exact PKR charges in **Admin Dashboard → Delivery**.
- **Tax configuration**: Initial tax rate is set to **9%** applied to the product subtotal (delivery shown separately), calculated on the server using integer-paisa arithmetic. Adjust in **Admin Dashboard → Tax (9%)** if requirements change. This setting is configurable and does not constitute legal tax advice.
- **Payment gateways**: Cash on Delivery is enabled by default. Bank Transfer requires entering your bank details in **Admin Dashboard → Settings**. Online Payment and Debit/Credit Card remain disabled until verified merchant credentials (`PAYMENT_GATEWAY_KEY`, `PAYMENT_GATEWAY_SECRET`) are configured.
- **Pages excluded by request**: No About Us or Contact Us pages or links exist anywhere in navigation or footer.

## Local Development

```bash
npm install
npm run dev
```

The Express API server and Vite dev middleware run on `http://localhost:3000`. Runtime data persists atomically to `data/store.json`.

## Deploying to Netlify + Supabase PostgreSQL

1. **Create a Supabase project** at https://supabase.com.
2. **Run database migrations**: Open the Supabase SQL Editor and run:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
3. **Create a Supabase Storage bucket** named `product-images` for admin-uploaded appliance photography.
4. **Configure Authentication**: Enable Email/Password auth in Supabase Auth and assign your admin user inside `public.user_roles`:
   ```sql
   insert into public.user_roles (user_id, role) values ('<YOUR_AUTH_USER_UUID>', 'admin');
   ```
5. **Connect GitHub repository to Netlify** (`netlify.toml` is preconfigured with `npm run build`, `dist` publish directory, `netlify/functions` directory, SPA fallback, and security headers).
6. **Configure Netlify Environment Variables** (Site settings → Environment variables):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` *(server-only — never add a `VITE_` prefix)*
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` *(optional)*
   - Redeploy after saving environment variables.
7. **Install Netlify serverless dependencies** if enabling the standalone functions in `netlify/functions/`:
   ```bash
   npm install @supabase/supabase-js @netlify/functions
   ```
8. **Connect your custom domain** in Netlify Domain Management and verify HTTPS.
9. **Test end-to-end**: verify all 12 products, colour swatch selection, cart merging after login, delivery fee blocking on unconfigured zones, 9% tax calculation, order confirmation, and admin RBAC isolation.
