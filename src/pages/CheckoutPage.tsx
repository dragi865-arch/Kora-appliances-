import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApplianceVisual } from '../components/ApplianceVisual';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatPkr } from '../lib/format';
import type { OrderRecord, PaymentMethod } from '../types';

interface CalcResponse {
  items: {
    productId: string;
    productName: string;
    imageUrl: string;
    visualKey: string;
    variantId: string;
    colorName: string;
    colorHex: string;
    unitPricePkr: number;
    quantity: number;
    lineSubtotalPkr: number;
  }[];
  stockIssues: string[];
  delivery: {
    selected: boolean;
    available: boolean;
    requiresConfiguration: boolean;
    reason: string;
    ratePkr: number | null;
    estimatedDays: string;
    requiresManualApproval: boolean;
  };
  pricing: {
    productSubtotalPkr: number;
    deliveryChargePkr: number;
    taxableSubtotalPkr: number;
    taxRatePercent: number;
    taxAmountPkr: number;
    totalPayablePkr: number;
    includeDeliveryInTax: boolean;
  };
  taxLabel: string;
  taxLegalNotice: string;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { storefront, cart, customer, clearCart, refreshStorefront } = useStore();
  const idempotencyRef = useRef<string>(crypto.randomUUID());

  const [fullName, setFullName] = useState(customer?.fullName || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');

  const [provinceId, setProvinceId] = useState('');
  const [cityId, setCityId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [completeAddress, setCompleteAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [referenceCode, setReferenceCode] = useState('');

  const [calc, setCalc] = useState<CalcResponse | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';
  const guestAllowed = storefront?.storeSettings.guestCheckoutEnabled ?? true;

  const filteredCities = useMemo(
    () => (storefront?.cities ?? []).filter((c) => c.provinceId === provinceId),
    [storefront, provinceId],
  );
  const filteredZones = useMemo(
    () => (storefront?.deliveryZones ?? []).filter((z) => z.cityId === cityId),
    [storefront, cityId],
  );

  // Pre-fill saved address if customer selects one
  const applySavedAddress = (addressId: string) => {
    const addr = customer?.addresses.find((a) => a.id === addressId);
    if (!addr) return;
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setProvinceId(addr.provinceId);
    setCityId(addr.cityId);
    setZoneId(addr.zoneId);
    setCompleteAddress(addr.completeAddress);
    setPostalCode(addr.postalCode);
  };

  // Server-authoritative recalculation whenever cart or selected zone changes
  useEffect(() => {
    if (cart.length === 0) return;
    let active = true;
    const run = async () => {
      setCalcLoading(true);
      try {
        const res = await apiFetch<CalcResponse>('/api/checkout/calculate', {
          method: 'POST',
          body: JSON.stringify({ items: cart, zoneId }),
        });
        if (active) setCalc(res);
      } catch {
        // Leave previous calc visible
      } finally {
        if (active) setCalcLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [cart, zoneId]);

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Nothing to check out</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Add appliances to your shopping cart before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-sm bg-accent px-6 text-sm font-medium text-white"
        >
          Browse Appliances
        </Link>
      </div>
    );
  }

  if (!guestAllowed && !customer) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Sign in required</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Guest checkout is currently disabled by the store administrator. Please sign in to complete your order.
        </p>
        <Link
          to="/login?next=/checkout"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-sm bg-accent px-6 text-sm font-medium text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const enabledPayments = (storefront?.storeSettings.paymentMethods ?? []).filter((m) => m.enabled);
  const selectedPayment = storefront?.storeSettings.paymentMethods.find((m) => m.id === paymentMethod);
  const deliveryReady = Boolean(calc?.delivery.available && calc.delivery.ratePkr !== null);
  const hasStockIssues = (calc?.stockIssues.length ?? 0) > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!deliveryReady) {
      setSubmitError(
        calc?.delivery.reason ||
          'Please select a delivery location with a configured delivery fee.',
      );
      return;
    }
    if (hasStockIssues) {
      setSubmitError(calc?.stockIssues[0] ?? 'Please resolve stock issues in your cart.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        authMode: customer ? 'customer' : 'none',
        body: JSON.stringify({
          idempotencyKey: idempotencyRef.current,
          items: cart,
          customer: { fullName, email, phone },
          delivery: { provinceId, cityId, zoneId, completeAddress, postalCode },
          paymentMethod,
          referenceCode,
          notes,
        }),
      });
      clearCart();
      await refreshStorefront();
      navigate(`/order-confirmation/${res.order.orderNumber}`, {
        state: { order: res.order },
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-border-subtle pb-6">
        <Link to="/cart" className="text-xs text-ink-muted hover:text-ink">
          ← Return to Cart
        </Link>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">
          Checkout
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          {/* Saved Address Quick Picker */}
          {customer && customer.addresses.length > 0 && (
            <div className="border border-border-subtle bg-surface-elevated p-5">
              <label htmlFor="saved-addr" className="block text-xs font-semibold text-ink">
                Use a Saved Address
              </label>
              <select
                id="saved-addr"
                defaultValue=""
                onChange={(e) => applySavedAddress(e.target.value)}
                className="mt-2 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              >
                <option value="">Choose saved address...</option>
                {customer.addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} — {a.completeAddress}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Step 1: Customer Information */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              1. Customer Information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="block text-xs font-medium text-ink-secondary">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-medium text-ink-secondary">
                  Phone Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-email" className="block text-xs font-medium text-ink-secondary">
                  Email Address *
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Step 2: Delivery Address (Pakistan) */}
          <section className="space-y-4 border-t border-border-subtle pt-8">
            <h2 className="font-display text-lg font-semibold text-ink">2. Delivery Address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-prov" className="block text-xs font-medium text-ink-secondary">
                  Province *
                </label>
                <select
                  id="co-prov"
                  required
                  value={provinceId}
                  onChange={(e) => {
                    setProvinceId(e.target.value);
                    setCityId('');
                    setZoneId('');
                  }}
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm focus:border-accent focus:outline-none"
                >
                  <option value="">Select province...</option>
                  {(storefront?.provinces ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="co-city" className="block text-xs font-medium text-ink-secondary">
                  City *
                </label>
                <select
                  id="co-city"
                  required
                  disabled={!provinceId}
                  value={cityId}
                  onChange={(e) => {
                    setCityId(e.target.value);
                    setZoneId('');
                  }}
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm disabled:opacity-50 focus:border-accent focus:outline-none"
                >
                  <option value="">Select city...</option>
                  {filteredCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-zone" className="block text-xs font-medium text-ink-secondary">
                  Area / Delivery Zone *
                </label>
                <select
                  id="co-zone"
                  required
                  disabled={!cityId}
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm disabled:opacity-50 focus:border-accent focus:outline-none"
                >
                  <option value="">Select area / locality...</option>
                  {filteredZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.areaName}
                      {z.ratePkr !== null
                        ? ` — ${formatPkr(z.ratePkr, symbol)}`
                        : ' (Rate pending admin configuration)'}
                    </option>
                  ))}
                </select>
              </div>

              {calc?.delivery.selected && !calc.delivery.available && (
                <div className="sm:col-span-2 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-semibold">Delivery fee unavailable for confirmation</p>
                  <p className="mt-1 text-xs leading-relaxed">{calc.delivery.reason}</p>
                  {calc.delivery.requiresConfiguration && (
                    <p className="mt-2 text-xs">
                      Store administrator? Configure exact PKR delivery rates in{' '}
                      <Link to="/admin/login" className="font-semibold underline">
                        Admin Dashboard → Delivery
                      </Link>
                      .
                    </p>
                  )}
                </div>
              )}

              {calc?.delivery.available && (
                <div className="sm:col-span-2 border border-border-subtle bg-surface p-3.5 text-xs text-ink-secondary">
                  <span className="font-semibold text-ink">
                    Delivery Fee: {formatPkr(calc.delivery.ratePkr ?? 0, symbol)}
                  </span>
                  {calc.delivery.estimatedDays && ` · Estimated: ${calc.delivery.estimatedDays}`}
                  {calc.delivery.requiresManualApproval &&
                    ' · Subject to manual admin delivery confirmation.'}
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor="co-addr" className="block text-xs font-medium text-ink-secondary">
                  Complete Street Address *
                </label>
                <input
                  id="co-addr"
                  required
                  value={completeAddress}
                  onChange={(e) => setCompleteAddress(e.target.value)}
                  placeholder="House/Flat number, street, block, landmark"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="co-postal" className="block text-xs font-medium text-ink-secondary">
                  Postal Code (Optional)
                </label>
                <input
                  id="co-postal"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g. 54000"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="co-notes" className="block text-xs font-medium text-ink-secondary">
                  Delivery Notes (Optional)
                </label>
                <input
                  id="co-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred timing or gate instructions"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Step 5: Payment Methods */}
          <section className="space-y-4 border-t border-border-subtle pt-8">
            <h2 className="font-display text-lg font-semibold text-ink">3. Payment Method</h2>
            <div className="space-y-3">
              {(storefront?.storeSettings.paymentMethods ?? []).map((pm) => (
                <label
                  key={pm.id}
                  className={`flex items-start gap-3 border p-4 transition-colors ${
                    pm.enabled
                      ? paymentMethod === pm.id
                        ? 'border-accent bg-surface-elevated cursor-pointer'
                        : 'border-border-subtle bg-surface-elevated cursor-pointer hover:border-border-strong'
                      : 'border-border-subtle bg-surface/60 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={pm.id}
                    disabled={!pm.enabled}
                    checked={paymentMethod === pm.id}
                    onChange={() => setPaymentMethod(pm.id)}
                    className="mt-1 accent-accent"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{pm.label}</span>
                      {!pm.enabled && (
                        <span className="text-xs text-ink-muted">Not configured</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{pm.description}</p>
                  </div>
                </label>
              ))}
            </div>

            {enabledPayments.length === 0 && (
              <p className="text-xs text-red-700">
                No payment methods are currently enabled. Configure at least one method in Admin Settings.
              </p>
            )}

            {selectedPayment?.id === 'bank_transfer' && selectedPayment.enabled && (
              <div className="border border-border-subtle bg-surface p-4 text-sm space-y-2">
                <p className="font-semibold text-ink">Bank Transfer Details</p>
                {selectedPayment.bankDetails?.bankName && (
                  <p className="text-xs text-ink-secondary">
                    Bank: <strong className="text-ink">{selectedPayment.bankDetails.bankName}</strong>
                    {' · '}Title:{' '}
                    <strong className="text-ink">{selectedPayment.bankDetails.accountTitle}</strong>
                    {' · '}Account:{' '}
                    <strong className="tabular-nums text-ink">
                      {selectedPayment.bankDetails.accountNumber}
                    </strong>
                    {selectedPayment.bankDetails.iban && ` · IBAN: ${selectedPayment.bankDetails.iban}`}
                  </p>
                )}
                <p className="text-xs text-ink-muted">{selectedPayment.bankDetails?.instructions}</p>
                <div>
                  <label htmlFor="bank-ref" className="mt-2 block text-xs font-medium text-ink">
                    Payment Reference / Transaction ID *
                  </label>
                  <input
                    id="bank-ref"
                    required
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    placeholder="Enter bank transfer reference number"
                    className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Summary & Charges Breakdown */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 border border-border-subtle bg-surface-elevated p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Order Summary</h2>

            <div className="mt-5 divide-y divide-border-subtle border-y border-border-subtle">
              {(calc?.items ?? []).map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}`}
                  className="flex items-center gap-3 py-3.5"
                >
                  <div className="h-14 w-16 shrink-0 overflow-hidden bg-surface">
                    <ApplianceVisual
                      imageUrl={item.imageUrl}
                      visualKey={item.visualKey}
                      alt={item.productName}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="truncate font-semibold text-ink">{item.productName}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-ink-secondary">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-border-strong"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      {item.colorName} · Qty {item.quantity}
                    </p>
                    <p className="text-ink-muted tabular-nums">
                      {formatPkr(item.unitPricePkr, symbol)} each
                    </p>
                  </div>
                  <p className="tabular-nums text-xs font-semibold text-ink">
                    {formatPkr(item.lineSubtotalPkr, symbol)}
                  </p>
                </div>
              ))}
            </div>

            {hasStockIssues && (
              <div className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {calc?.stockIssues.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
              </div>
            )}

            {/* Required Charges Order: Product Subtotal, Delivery Charges, Taxable Subtotal, Tax (9%), Total Payable */}
            <dl className="mt-5 space-y-2.5 border-b border-border-subtle pb-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-secondary">1. Product Subtotal</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {calc ? formatPkr(calc.pricing.productSubtotalPkr, symbol) : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">2. Delivery Charges</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {calc?.delivery.available
                    ? formatPkr(calc.delivery.ratePkr ?? 0, symbol)
                    : 'Not configured'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">3. Taxable Subtotal</dt>
                <dd className="tabular-nums font-medium text-ink">
                  {calc ? formatPkr(calc.pricing.taxableSubtotalPkr, symbol) : '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-secondary">
                  4. {calc?.taxLabel ?? `Tax (${storefront?.taxSettings.ratePercent ?? 9}%)`}
                </dt>
                <dd className="tabular-nums font-medium text-ink">
                  {calc ? formatPkr(calc.pricing.taxAmountPkr, symbol) : '—'}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex justify-between text-base font-semibold text-ink">
              <span>5. Total Payable</span>
              <span className="tabular-nums">
                {calcLoading
                  ? '...'
                  : calc
                    ? formatPkr(calc.pricing.totalPayablePkr, symbol)
                    : '—'}
              </span>
            </div>

            {calc?.taxLegalNotice && (
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                {calc.taxLegalNotice}
              </p>
            )}

            {submitError && (
              <div className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !deliveryReady || hasStockIssues || enabledPayments.length === 0}
              className="mt-6 h-12 w-full rounded-sm bg-accent text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-border-strong disabled:text-ink-muted"
            >
              {submitting ? 'Submitting Order...' : 'Place Order'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
