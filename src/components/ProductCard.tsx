import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr, getProductStockSummary } from '../lib/format';
import type { Product } from '../types';
import { ApplianceVisual } from './ApplianceVisual';

export function ProductCard({ product }: { product: Product }) {
  const {
    storefront,
    isWishlisted,
    toggleWishlist,
    openQuickView,
    addToCart,
    showToast,
  } = useStore();

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';
  const wishlisted = isWishlisted(product.id);
  const stock = getProductStockSummary(product);
  const availableVariants = product.variants.filter((v) => v.stockQty > 0);

  const handleQuickAdd = () => {
    if (!stock.available) {
      showToast(`${product.name} is currently out of stock.`, 'error');
      return;
    }
    if (availableVariants.length > 1) {
      openQuickView(product);
      return;
    }
    const only = availableVariants[0];
    if (only) {
      addToCart(product.id, only.id, 1);
    }
  };

  return (
    <article className="group flex h-full flex-col bg-surface-elevated border border-border-subtle transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <ApplianceVisual
            imageUrl={product.imageUrl}
            visualKey={product.visualKey}
            alt={product.name}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Subtle Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-elevated/90 text-ink shadow-xs transition-colors hover:bg-surface-elevated"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-accent text-accent' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>{product.categoryName}</span>
          <span className={stock.available ? 'text-ink-secondary' : 'text-red-700'}>
            {stock.label}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-2 font-display text-base font-semibold text-ink hover:text-accent transition-colors"
        >
          {product.name}
        </Link>

        <p className="mt-1 tabular-nums text-[15px] font-medium text-ink">
          {formatPkr(product.pricePkr, symbol)}
        </p>

        {/* Colour swatch indicators */}
        {product.variants.length > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              {product.variants.map((variant) => (
                <span
                  key={variant.id}
                  title={`${variant.colorName}${variant.stockQty <= 0 ? ' (Out of stock)' : ''}`}
                  className={`h-3.5 w-3.5 rounded-full border border-border-strong ${
                    variant.stockQty <= 0 ? 'opacity-35' : ''
                  }`}
                  style={{ backgroundColor: variant.colorHex }}
                />
              ))}
            </div>
            <span className="text-xs text-ink-muted">
              {product.variants.length} {product.variants.length === 1 ? 'colour' : 'colours'}
            </span>
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-5">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!stock.available}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-ink-muted whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {availableVariants.length > 1 ? 'Select Colour' : 'Add to Cart'}
          </button>
          <button
            type="button"
            onClick={() => openQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-border-subtle text-ink hover:bg-surface transition-colors"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
