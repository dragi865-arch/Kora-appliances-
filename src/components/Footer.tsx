import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { safeHref } from '../lib/format';

export function Footer() {
  const { storefront } = useStore();
  const businessName = storefront?.storeSettings.businessName || 'Kora Appliances';
  const tagline =
    storefront?.storeSettings.tagline ||
    'Discover premium home appliances designed for modern homes.';
  const categories = storefront?.categories ?? [];
  const social = storefront?.storeSettings.socialLinks;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border-subtle bg-surface">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-ink">
              {businessName}
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-ink-secondary">{tagline}</p>
            <p className="text-xs text-ink-muted">
              Pricing displayed in Pakistani Rupees (PKR / Rs).
            </p>
          </div>

          {/* Product Categories */}
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Categories</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-ink-secondary">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="transition-colors hover:text-ink"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Shopping Information */}
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Shopping</h3>
            <ul className="mt-4 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to="/shop" className="transition-colors hover:text-ink">
                  Shop All Products
                </Link>
              </li>
              <li>
                <Link to="/offers" className="transition-colors hover:text-ink">
                  Special Offers
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition-colors hover:text-ink">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/orders" className="transition-colors hover:text-ink">
                  My Orders &amp; Tracking
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="transition-colors hover:text-ink">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link to="/account" className="transition-colors hover:text-ink">
                  My Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Social */}
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Policies &amp; Help</h3>
            <ul className="mt-4 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to="/delivery-policy" className="transition-colors hover:text-ink">
                  Delivery and Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/returns-policy" className="transition-colors hover:text-ink">
                  Returns and Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="transition-colors hover:text-ink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition-colors hover:text-ink">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/faq" className="transition-colors hover:text-ink">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>

            {social && (
              <div className="mt-6 flex items-center gap-4 text-xs font-medium text-ink-secondary">
                <a
                  href={safeHref(social.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ink"
                >
                  Instagram
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={safeHref(social.facebook)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ink"
                >
                  Facebook
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={safeHref(social.youtube)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ink"
                >
                  YouTube
                </a>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border-subtle pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            &copy; {year} {businessName}. All rights reserved.
          </p>
          <Link to="/admin/login" className="hover:text-ink">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
