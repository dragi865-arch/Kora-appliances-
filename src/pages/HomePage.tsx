import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Headphones, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { ApplianceVisual } from '../components/ApplianceVisual';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

const GROUP_IMAGES: Record<string, string> = {
  refrigeration: '/src/assets/images/cat_refrigerator_1798116820536.jpg',
  cooking: '/src/assets/images/cat_oven_cooking_1798116820539.jpg',
  small: '/src/assets/images/cat_kettle_toaster_1798116820945.jpg',
};

export function HomePage() {
  const { storefront, loading, loadError, refreshStorefront } = useStore();

  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [nlBusy, setNlBusy] = useState(false);
  const [nlMessage, setNlMessage] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [showUnsubscribe, setShowUnsubscribe] = useState(false);
  const [unsubEmail, setUnsubEmail] = useState('');

  if (loading) {
    return (
      <div className="mx-auto max-w-[1380px] px-4 py-20 sm:px-6 lg:px-8">
        <div className="h-[460px] animate-pulse rounded-sm bg-surface" />
      </div>
    );
  }

  if (loadError || !storefront) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Unable to load catalogue</h1>
        <p className="mt-2 text-sm text-ink-secondary">{loadError}</p>
        <button
          type="button"
          onClick={() => void refreshStorefront()}
          className="mt-6 h-10 rounded-sm bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Retry
        </button>
      </div>
    );
  }

  const { heroImageUrl, categories, bestSellers, promotions, newArrivals, featured } = storefront;

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setNlMessage(null);
    if (!consent) {
      setNlMessage({ text: 'Please confirm consent to receive email updates.', tone: 'err' });
      return;
    }
    setNlBusy(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email, consent: true }),
      });
      setNlMessage({ text: res.message, tone: 'ok' });
      setEmail('');
      setConsent(false);
    } catch (err) {
      setNlMessage({
        text: err instanceof Error ? err.message : 'Unable to subscribe right now.',
        tone: 'err',
      });
    } finally {
      setNlBusy(false);
    }
  };

  const handleUnsubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setNlBusy(true);
    setNlMessage(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ email: unsubEmail }),
      });
      setNlMessage({ text: res.message, tone: 'ok' });
      setUnsubEmail('');
      setShowUnsubscribe(false);
    } catch (err) {
      setNlMessage({
        text: err instanceof Error ? err.message : 'Unable to unsubscribe right now.',
        tone: 'err',
      });
    } finally {
      setNlBusy(false);
    }
  };

  return (
    <div>
      {/* SECTION 1: HERO BANNER */}
      <section className="relative overflow-hidden bg-ink">
        <div className="relative mx-auto min-h-[500px] max-w-[1440px] lg:min-h-[600px]">
          <img
            src={heroImageUrl}
            alt="Modern kitchen featuring built-in oven, stainless steel refrigerator, and clean stone surfaces"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-ink/82 via-ink/55 to-ink/15"
            aria-hidden="true"
          />
          <div className="relative z-10 flex min-h-[500px] items-center px-5 py-16 sm:px-8 lg:min-h-[600px] lg:px-14">
            <div className="max-w-xl">
              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
                Upgrade Your Everyday Living
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
                Discover premium home appliances designed for modern homes.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/shop"
                  className="inline-flex h-12 items-center justify-center rounded-sm bg-white px-7 text-sm font-semibold text-ink transition-colors hover:bg-surface whitespace-nowrap"
                >
                  Shop Now
                </Link>
                <a
                  href="#categories"
                  className="inline-flex h-12 items-center justify-center rounded-sm border border-white/50 px-7 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
                >
                  Explore Categories
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SHOP BY CATEGORY */}
      <section id="categories" className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Shop by Category
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              All twelve appliance categories tailored for Pakistani households.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover whitespace-nowrap"
          >
            View All Products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group flex flex-col border border-border-subtle bg-surface-elevated transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-surface">
                <ApplianceVisual
                  imageUrl={cat.imageUrl}
                  visualKey={cat.visualKey}
                  alt={cat.singularName}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-base font-semibold text-ink">
                  {cat.singularName}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  {cat.description}
                </p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-accent group-hover:text-accent-hover">
                  Explore Products <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* SECTION 3: BEST SELLERS (Admin-selected only; zero invented stats) */}
      <section className="border-y border-border-subtle bg-surface">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Best Sellers
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Curated selection designated manually by the store administrator.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover whitespace-nowrap"
            >
              Browse Full Catalogue <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {bestSellers.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="mt-8 border border-border-subtle bg-surface-elevated p-8 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div>
                <p className="font-display text-base font-semibold text-ink">
                  No best sellers have been designated yet
                </p>
                <p className="mt-1 text-sm text-ink-secondary">
                  We never fabricate sales rankings. Once the store administrator selects best-selling appliances in the admin dashboard, they will appear here automatically.
                </p>
              </div>
              <Link
                to="/shop"
                className="mt-4 inline-flex h-10 shrink-0 items-center justify-center rounded-sm bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover sm:mt-0 whitespace-nowrap"
              >
                Shop All Appliances
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: PROMOTIONAL BANNERS (Admin-controlled; zero fake discounts) */}
      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Curated Appliance Collections
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Explore refrigeration, cooking, and countertop collections. Promotional offers appear only when activated by the administrator.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {promotions.map((promo) => (
            <div
              key={promo.id}
              className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden bg-ink"
            >
              <img
                src={GROUP_IMAGES[promo.group] || heroImageUrl}
                alt={promo.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/45 to-ink/15"
                aria-hidden="true"
              />
              <div className="relative z-10 p-7">
                {promo.isActive && (promo.badgeText || promo.discountPercent) && (
                  <p className="mb-2 text-xs font-semibold text-white/90">
                    {[
                      promo.badgeText,
                      promo.discountPercent ? `${promo.discountPercent}% Off` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                <h3 className="font-display text-2xl font-semibold text-white">{promo.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/80">{promo.subtitle}</p>
                <Link
                  to={promo.ctaHref}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-white underline underline-offset-4 hover:text-white/80"
                >
                  {promo.ctaLabel} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: NEW ARRIVALS */}
      <section className="border-t border-border-subtle bg-canvas">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                New Arrivals
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Most recently added appliances ordered by catalogue creation date.
              </p>
            </div>
            <Link
              to="/shop?sort=newest"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover whitespace-nowrap"
            >
              See All New Arrivals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: FEATURED PRODUCTS */}
      <section className="border-t border-border-subtle bg-surface">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Featured Products
              </h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Signature appliances selected by the store administrator.
              </p>
            </div>
          </div>

          {featured.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink-secondary">
              No featured products are currently selected. Administrators can feature any appliance from the Admin Dashboard.
            </p>
          )}
        </div>
      </section>

      {/* SECTION 7: WHY CHOOSE US */}
      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Why Choose Us
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Transparent PKR pricing, reliable delivery workflows, and clear policies built for everyday confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Quality Appliances',
              desc: 'Carefully specified refrigeration, cooking, and countertop appliances designed for 220–240V Pakistani homes.',
            },
            {
              icon: Truck,
              title: 'Convenient Local Delivery',
              desc: 'Zone-based delivery across major Pakistani cities with transparent, administrator-verified shipping charges.',
            },
            {
              icon: ShoppingBag,
              title: 'Easy Online Shopping',
              desc: 'Visual colour selection, persistent carts, automatic 9% tax calculation, and clear order receipts.',
            },
            {
              icon: Headphones,
              title: 'Customer Support',
              desc: 'Clear order tracking from confirmation through dispatch and delivery inside your customer account.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col border border-border-subtle bg-surface-elevated p-6"
              >
                <Icon className="h-5 w-5 text-accent" />
                <h3 className="mt-4 font-display text-base font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 8: NEWSLETTER */}
      <section className="border-t border-border-subtle bg-ink text-white">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Stay Informed on New Arrivals
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
                Subscribe for product updates and newly configured offers. We respect your inbox and provide simple one-step unsubscription at any time.
              </p>
            </div>

            <div>
              {!showUnsubscribe ? (
                <form onSubmit={handleSubscribe} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Email address for newsletter"
                      className="h-12 flex-1 rounded-sm border border-white/25 bg-white/10 px-4 text-sm text-white placeholder:text-white/55 focus:border-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={nlBusy}
                      className="h-12 shrink-0 rounded-sm bg-white px-7 text-sm font-semibold text-ink transition-colors hover:bg-surface disabled:opacity-60 whitespace-nowrap"
                    >
                      {nlBusy ? 'Saving...' : 'Subscribe'}
                    </button>
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-white/75">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-white"
                    />
                    <span>
                      I consent to receive catalogue updates and promotional announcements from{' '}
                      {storefront.storeSettings.businessName}. I can unsubscribe anytime.
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUnsubscribe(true);
                      setNlMessage(null);
                    }}
                    className="text-xs text-white/65 underline underline-offset-4 hover:text-white"
                  >
                    Need to unsubscribe?
                  </button>
                </form>
              ) : (
                <form onSubmit={handleUnsubscribe} className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={unsubEmail}
                      onChange={(e) => setUnsubEmail(e.target.value)}
                      placeholder="Email to unsubscribe"
                      aria-label="Email address to unsubscribe"
                      className="h-12 flex-1 rounded-sm border border-white/25 bg-white/10 px-4 text-sm text-white placeholder:text-white/55 focus:border-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={nlBusy}
                      className="h-12 shrink-0 rounded-sm bg-white px-7 text-sm font-semibold text-ink transition-colors hover:bg-surface disabled:opacity-60 whitespace-nowrap"
                    >
                      {nlBusy ? 'Updating...' : 'Unsubscribe'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUnsubscribe(false);
                      setNlMessage(null);
                    }}
                    className="text-xs text-white/65 underline underline-offset-4 hover:text-white"
                  >
                    Back to subscribe
                  </button>
                </form>
              )}

              {nlMessage && (
                <p
                  className={`mt-3 text-sm ${
                    nlMessage.tone === 'ok' ? 'text-white' : 'text-red-300'
                  }`}
                >
                  {nlMessage.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
