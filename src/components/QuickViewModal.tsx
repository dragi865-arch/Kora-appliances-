import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr, getVariantStockLabel } from '../lib/format';
import { ApplianceVisual } from './ApplianceVisual';

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView, addToCart, storefront } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!quickViewProduct) return;
    setError('');
    setQty(1);
    const available = quickViewProduct.variants.filter((v) => v.stockQty > 0);
    setSelectedVariantId(available.length === 1 ? available[0]!.id : '');
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';
  const selectedVariant = quickViewProduct.variants.find((v) => v.id === selectedVariantId);
  const stockInfo = getVariantStockLabel(selectedVariant);
  const unitPrice =
    selectedVariant && typeof selectedVariant.priceOverridePkr === 'number' && selectedVariant.priceOverridePkr > 0
      ? selectedVariant.priceOverridePkr
      : quickViewProduct.pricePkr;

  const handleAdd = () => {
    if (quickViewProduct.variants.length > 0 && !selectedVariantId) {
      setError('Please select a colour before adding to cart.');
      return;
    }
    const res = addToCart(quickViewProduct.id, selectedVariantId, qty);
    if (res.ok) {
      closeQuickView();
    } else if (res.error) {
      setError(res.error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={closeQuickView}
    >
      <div
        className="relative grid w-full max-w-3xl overflow-hidden rounded-sm bg-canvas shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close quick view"
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-elevated/90 text-ink hover:bg-surface"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-[4/3] bg-surface md:aspect-auto">
          <ApplianceVisual
            imageUrl={selectedVariant?.imageUrl || quickViewProduct.imageUrl}
            visualKey={quickViewProduct.visualKey}
            alt={quickViewProduct.name}
            className="h-full w-full"
          />
        </div>

        <div className="flex flex-col p-6">
          <p className="text-xs text-ink-muted">{quickViewProduct.categoryName}</p>
          <h2 id="quick-view-title" className="mt-1 font-display text-2xl font-semibold text-ink">
            {quickViewProduct.name}
          </h2>
          <p className="mt-2 tabular-nums text-lg font-semibold text-ink">
            {formatPkr(unitPrice, symbol)}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {quickViewProduct.shortDescription}
          </p>

          {/* Colour selection */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink">Select Colour</span>
              <span className="text-ink-muted">
                {selectedVariant ? selectedVariant.colorName : 'Required'}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {quickViewProduct.variants.map((variant) => {
                const selected = variant.id === selectedVariantId;
                const disabled = variant.stockQty <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setError('');
                      setQty(1);
                    }}
                    className={`inline-flex h-10 items-center gap-2 rounded-sm border px-3 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-accent bg-accent/5 text-ink'
                        : 'border-border-subtle text-ink-secondary hover:border-border-strong'
                    } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-border-strong"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                    <span>{variant.colorName}</span>
                  </button>
                );
              })}
            </div>
            {selectedVariant && (
              <p className="mt-2 text-xs text-ink-muted">
                Status: {stockInfo.label} · Max qty: {selectedVariant.stockQty}
              </p>
            )}
          </div>

          {/* Quantity */}
          <div className="mt-5 flex items-center gap-3">
            <div className="inline-flex h-10 items-center rounded-sm border border-border-subtle bg-surface-elevated">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="inline-flex h-full w-10 items-center justify-center text-ink hover:bg-surface"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQty((q) =>
                    selectedVariant ? Math.min(selectedVariant.stockQty, q + 1) : q + 1,
                  )
                }
                className="inline-flex h-full w-10 items-center justify-center text-ink hover:bg-surface"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="h-10 flex-1 rounded-sm bg-accent px-5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
            >
              Add to Cart
            </button>
          </div>

          {error && <p className="mt-2.5 text-xs text-red-700">{error}</p>}

          <Link
            to={`/products/${quickViewProduct.slug}`}
            onClick={closeQuickView}
            className="mt-5 inline-flex text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            View full specifications &amp; details
          </Link>
        </div>
      </div>
    </div>
  );
}
