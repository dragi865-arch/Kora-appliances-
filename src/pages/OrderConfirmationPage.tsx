import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatPkr, formatShortDate } from '../lib/format';
import type { OrderRecord } from '../types';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const { storefront, customer } = useStore();
  const stateOrder = (location.state as { order?: OrderRecord } | null)?.order;

  const [order, setOrder] = useState<OrderRecord | null>(stateOrder ?? null);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!stateOrder);

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';

  useEffect(() => {
    if (stateOrder || !orderNumber) return;
    let active = true;
    const load = async () => {
      try {
        const res = await apiFetch<{ order: OrderRecord }>(
          `/api/orders/track/${encodeURIComponent(orderNumber)}`,
          { authMode: customer ? 'customer' : 'none' },
        );
        if (active) setOrder(res.order);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Unable to load order.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [orderNumber, stateOrder, customer]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber) return;
    setError('');
    try {
      const res = await apiFetch<{ order: OrderRecord }>(
        `/api/orders/track/${encodeURIComponent(orderNumber)}?email=${encodeURIComponent(verifyEmail)}`,
      );
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order lookup failed.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-ink-secondary">
        Loading order confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <h1 className="font-display text-2xl font-semibold text-ink">Verify Order Access</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {error || 'Enter the email address used during checkout to view this order receipt.'}
        </p>
        <form onSubmit={handleLookup} className="mt-5 space-y-3">
          <input
            type="email"
            required
            value={verifyEmail}
            onChange={(e) => setVerifyEmail(e.target.value)}
            placeholder="Checkout email address"
            className="h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm"
          />
          <button
            type="submit"
            className="h-11 w-full rounded-sm bg-accent text-sm font-medium text-white"
          >
            View Receipt
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="border border-border-subtle bg-surface-elevated p-6 sm:p-10">
        <div className="flex items-start gap-3 border-b border-border-subtle pb-6">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-accent" />
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
              Order Received
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Order <strong className="tabular-nums text-ink">{order.orderNumber}</strong> · Status:{' '}
              <strong className="text-ink">{order.status}</strong> · {formatShortDate(order.createdAt)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <h2 className="font-semibold text-ink">Customer</h2>
            <p className="mt-1 text-ink-secondary">{order.customer.fullName}</p>
            <p className="text-ink-secondary">{order.customer.phone}</p>
            <p className="text-ink-secondary">{order.customer.email}</p>
          </div>
          <div>
            <h2 className="font-semibold text-ink">Delivery Address</h2>
            <p className="mt-1 text-ink-secondary">{order.delivery.completeAddress}</p>
            <p className="text-ink-secondary">
              {order.delivery.areaName}, {order.delivery.cityName}
            </p>
            <p className="text-ink-secondary">
              {order.delivery.provinceName}
              {order.delivery.postalCode ? ` · ${order.delivery.postalCode}` : ''}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-border-subtle pt-6">
          <h2 className="font-semibold text-ink text-sm">Purchased Products</h2>
          <div className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {order.items.map((item) => (
              <div
                key={`${item.productId}-${item.variantId}`}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-ink">{item.productName}</p>
                  <p className="text-xs text-ink-secondary">
                    Colour: {item.colorName} · Qty: {item.quantity} ·{' '}
                    <span className="tabular-nums">{formatPkr(item.unitPricePkr, symbol)}</span> each
                  </p>
                </div>
                <p className="tabular-nums font-medium text-ink">
                  {formatPkr(item.lineSubtotalPkr, symbol)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <dl className="mt-6 space-y-2 text-sm border-b border-border-subtle pb-5">
          <div className="flex justify-between">
            <dt className="text-ink-secondary">Payment Method</dt>
            <dd className="font-medium text-ink">
              {order.payment.methodLabel}
              {order.payment.referenceCode ? ` (Ref: ${order.payment.referenceCode})` : ''}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-secondary">Product Subtotal</dt>
            <dd className="tabular-nums">{formatPkr(order.pricing.productSubtotalPkr, symbol)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-secondary">Delivery Charge</dt>
            <dd className="tabular-nums">{formatPkr(order.pricing.deliveryChargePkr, symbol)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-secondary">Tax ({order.pricing.taxRatePercent}%)</dt>
            <dd className="tabular-nums">{formatPkr(order.pricing.taxAmountPkr, symbol)}</dd>
          </div>
          <div className="flex justify-between pt-2 text-base font-semibold text-ink">
            <dt>Final Total</dt>
            <dd className="tabular-nums">{formatPkr(order.pricing.totalPayablePkr, symbol)}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/orders"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-accent px-6 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Track Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong px-6 text-sm font-medium text-ink hover:bg-surface"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
