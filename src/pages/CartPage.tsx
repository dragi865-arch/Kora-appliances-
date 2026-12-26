import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { ApplianceVisual } from '../components/ApplianceVisual';
import { useStore } from '../context/StoreContext';
import { formatPkr } from '../lib/format';

export function CartPage() {
  const {
    storefront,
    cart,
    cartSubtotalPkr,
    updateCartQty,
    removeFromCart,
    clearCart,
  } = useStore();

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';
  const taxRate = storefront?.taxSettings.ratePercent ?? 9;

  const lines = cart
    .map((item) => {
      const product = storefront?.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) return null;
      const unitPrice =
        typeof variant.priceOverridePkr === 'number' && variant.priceOverridePkr > 0
          ? variant.priceOverridePkr
          : product.pricePkr;
      return {
        ...item,
        product,
        variant,
        unitPrice,
        lineTotal: Math.round(unitPrice * 100 * item.quantity) / 100,
      };
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Your cart is empty</h1>
        <p className="mt-3 text-sm text-ink-secondary">
          Explore our twelve home appliance categories and select your preferred colour to begin.
        </p>
        <Link
          to="/shop"
          className="mt-8 inline-flex h-11 items-center justify-center rounded-sm bg-accent px-7 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Explore Appliances
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Same product in different colours appears as separate cart lines.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {lines.map((line) => (
              <div
                key={`${line.productId}-${line.variantId}`}
                className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/products/${line.product.slug}`}
                  className="h-24 w-28 shrink-0 overflow-hidden border border-border-subtle bg-surface"
                >
                  <ApplianceVisual
                    imageUrl={line.variant.imageUrl || line.product.imageUrl}
                    visualKey={line.product.visualKey}
                    alt={line.product.name}
                    className="h-full w-full"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${line.product.slug}`}
                    className="font-display text-base font-semibold text-ink hover:text-accent"
                  >
                    {line.product.name}
                  </Link>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-secondary">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-border-strong"
                      style={{ backgroundColor: line.variant.colorHex }}
                    />
                    <span>Colour: {line.variant.colorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Unit: {formatPkr(line.unitPrice, symbol)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Available stock limit: {line.variant.stockQty}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex h-10 items-center rounded-sm border border-border-subtle bg-surface-elevated">
                    <button
                      type="button"
                      aria-label={`Decrease quantity for ${line.product.name}`}
                      onClick={() =>
                        updateCartQty(line.productId, line.variantId, line.quantity - 1)
                      }
                      className="inline-flex h-full w-9 items-center justify-center hover:bg-surface"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-medium tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity for ${line.product.name}`}
                      onClick={() =>
                        updateCartQty(line.productId, line.variantId, line.quantity + 1)
                      }
                      disabled={line.quantity >= line.variant.stockQty}
                      className="inline-flex h-full w-9 items-center justify-center hover:bg-surface disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-28 text-right tabular-nums text-sm font-semibold text-ink">
                    {formatPkr(line.lineTotal, symbol)}
                  </p>

                  <button
                    type="button"
                    aria-label={`Remove ${line.product.name} (${line.variant.colorName})`}
                    onClick={() => removeFromCart(line.productId, line.variantId)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="border border-border-subtle bg-surface-elevated p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Order Summary</h2>
            <dl className="mt-5 space-y-3 border-b border-border-subtle pb-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Product Subtotal</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {formatPkr(cartSubtotalPkr, symbol)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Delivery Charges</dt>
                <dd className="text-ink-muted">Calculated at checkout</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">Tax ({taxRate}%)</dt>
                <dd className="text-ink-muted">Verified at checkout</dd>
              </div>
            </dl>
            <div className="mt-5 flex justify-between text-base font-semibold text-ink">
              <span>Estimated Subtotal</span>
              <span className="tabular-nums">{formatPkr(cartSubtotalPkr, symbol)}</span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Final prices, variant stock, Pakistani delivery charge, and {taxRate}% tax are revalidated on the server before order confirmation.
            </p>
            <Link
              to="/checkout"
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-sm bg-accent text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              Proceed to Checkout
            </Link>
            <Link
              to="/shop"
              className="mt-3 block text-center text-xs font-medium text-ink-secondary hover:text-ink"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
