import { FormEvent, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr } from '../lib/format';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Refrigerators', to: '/category/refrigerators' },
  { label: 'Freezers', to: '/category/freezers' },
  { label: 'Water Coolers', to: '/category/water-coolers' },
  { label: 'Ice Makers', to: '/category/ice-makers' },
  { label: 'Stoves', to: '/category/stoves' },
  { label: 'Ovens', to: '/category/ovens' },
  { label: 'Microwave Ovens', to: '/category/microwave-ovens' },
  { label: 'Air Fryers', to: '/category/air-fryers' },
  { label: 'Deep Fryers', to: '/category/deep-fryers' },
  { label: 'Electric Kettles', to: '/category/electric-kettles' },
  { label: 'Toasters', to: '/category/toasters' },
  { label: 'Sandwich Makers', to: '/category/sandwich-makers' },
  { label: 'Special Offers', to: '/offers' },
];

export function Header() {
  const { storefront, cartCount, wishlist, customer } = useStore();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const businessName = storefront?.storeSettings.businessName || 'Kora Appliances';
  const currencySymbol = storefront?.storeSettings.currencySymbol || 'Rs';

  const quickMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !storefront) return [];
    return storefront.products
      .filter((p) => {
        const colors = p.variants.map((v) => v.colorName.toLowerCase()).join(' ');
        return (
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          colors.includes(q) ||
          String(p.pricePkr).includes(q)
        );
      })
      .slice(0, 5);
  }, [query, storefront]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchFocused(false);
    setMobileSearchOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-canvas/95 backdrop-blur-md">
      {/* Primary header row */}
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-surface lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 sm:text-xl"
          >
            {businessName}
          </Link>
        </div>

        {/* Desktop Search Bar */}
        <div className="relative hidden flex-1 max-w-md md:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search appliances, categories, colours, or price..."
              aria-label="Search products"
              className="h-10 w-full rounded-md border border-border-subtle bg-surface-elevated pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </form>

          {searchFocused && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-50 rounded-md border border-border-subtle bg-surface-elevated p-2 shadow-lg">
              {quickMatches.length > 0 ? (
                <ul>
                  {quickMatches.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/products/${item.slug}`}
                        className="flex items-center justify-between gap-3 rounded px-3 py-2 text-sm hover:bg-surface"
                      >
                        <span className="truncate font-medium text-ink">
                          {item.name}
                          <span className="ml-2 font-normal text-ink-muted">
                            {item.categoryName}
                          </span>
                        </span>
                        <span className="shrink-0 tabular-nums text-xs font-medium text-ink-secondary">
                          {formatPkr(item.pricePkr, currencySymbol)}
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li className="mt-1 border-t border-border-subtle pt-1">
                    <button
                      type="button"
                      onMouseDown={() => {
                        navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
                        setSearchFocused(false);
                      }}
                      className="w-full rounded px-3 py-2 text-left text-xs font-medium text-accent hover:bg-surface"
                    >
                      View all results for &ldquo;{query.trim()}&rdquo;
                    </button>
                  </li>
                </ul>
              ) : (
                <p className="px-3 py-3 text-sm text-ink-muted">
                  No matching appliances found for &ldquo;{query.trim()}&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-surface md:hidden"
          >
            <Search className="h-5 w-5" />
          </button>

          <Link
            to={customer ? '/account' : '/login'}
            className="inline-flex h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-ink hover:bg-surface whitespace-nowrap shrink-0"
            aria-label={customer ? 'My Account' : 'Customer Login'}
          >
            <User className="h-4.5 w-4.5" />
            <span className="hidden sm:inline">{customer ? 'Account' : 'Sign In'}</span>
          </Link>

          <Link
            to="/wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-surface shrink-0"
            aria-label={`Wishlist (${wishlist.length} items)`}
          >
            <Heart className="h-4.5 w-4.5" />
            {wishlist.length > 0 && (
              <span className="ml-0.5 text-[11px] font-semibold tabular-nums text-accent">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-3 text-sm font-medium text-white hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
            aria-label={`Shopping cart (${cartCount} items)`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">{cartCount}</span>
          </Link>
        </div>
      </div>

      {/* Expandable Mobile Search */}
      {mobileSearchOpen && (
        <div className="border-t border-border-subtle bg-canvas px-4 py-3 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search appliances, colours, price..."
              className="h-11 w-full rounded-md border border-border-subtle bg-surface-elevated pl-9 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </form>
        </div>
      )}

      {/* Desktop Category Navigation Strip (single-line, scrollable if narrow, clean typography) */}
      <nav
        aria-label="Primary categories"
        className="hidden border-t border-border-subtle bg-canvas lg:block"
      >
        <div className="no-scrollbar mx-auto flex h-11 max-w-[1380px] items-center gap-5 overflow-x-auto px-6 lg:px-8">
          {NAV_ITEMS.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-accent after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-accent'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-[82vw] max-w-xs flex-col bg-canvas shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
              <span className="font-display text-lg font-bold text-ink">{businessName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <p className="mb-2 text-xs font-medium text-ink-muted">Catalogue</p>
              <ul className="space-y-1">
                <li>
                  <Link
                    to="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-md px-2 py-2.5 text-sm font-medium text-ink hover:bg-surface"
                  >
                    Shop All Products
                  </Link>
                </li>
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block rounded-md px-2 py-2.5 text-sm hover:bg-surface ${
                        location.pathname === item.to
                          ? 'font-semibold text-accent'
                          : 'font-medium text-ink-secondary'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-border-subtle pt-4">
                <p className="mb-2 text-xs font-medium text-ink-muted">Account &amp; Orders</p>
                <ul className="space-y-1">
                  <li>
                    <Link
                      to={customer ? '/account' : '/login'}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-md px-2 py-2.5 text-sm text-ink-secondary hover:bg-surface"
                    >
                      {customer ? 'My Account' : 'Customer Login'}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-md px-2 py-2.5 text-sm text-ink-secondary hover:bg-surface"
                    >
                      My Orders &amp; Tracking
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/wishlist"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-md px-2 py-2.5 text-sm text-ink-secondary hover:bg-surface"
                    >
                      Wishlist ({wishlist.length})
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/admin/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-md px-2 py-2.5 text-sm text-ink-muted hover:bg-surface"
                    >
                      Admin Portal
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
