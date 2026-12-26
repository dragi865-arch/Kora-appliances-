import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatPkr, formatShortDate } from '../lib/format';
import type { OrderRecord, OrderStatus, PublicUser } from '../types';

const STATUS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'Delivered',
];

function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return <p className="text-xs font-semibold text-red-700">Order Status: Cancelled</p>;
  }
  const activeIdx = STATUS_STEPS.indexOf(status);
  return (
    <ol className="mt-4 grid grid-cols-5 gap-2 text-[11px]">
      {STATUS_STEPS.map((step, idx) => (
        <li key={step} className="space-y-1.5">
          <div
            className={`h-1 w-full ${idx <= activeIdx ? 'bg-accent' : 'bg-border-subtle'}`}
          />
          <span className={idx <= activeIdx ? 'font-semibold text-ink' : 'text-ink-muted'}>
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function AccountPage() {
  const { customer, setCustomerProfile, logoutCustomer, storefront, showToast } = useStore();
  const [fullName, setFullName] = useState(customer?.fullName || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrProv, setAddrProv] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrZone, setAddrZone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  useEffect(() => {
    if (customer) {
      setFullName(customer.fullName);
      setPhone(customer.phone);
    }
  }, [customer]);

  if (!customer) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Sign in to view your account</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Manage your profile, saved delivery addresses, and order history.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/login"
            className="inline-flex h-10 items-center rounded-sm bg-accent px-5 text-sm font-medium text-white"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="inline-flex h-10 items-center rounded-sm border border-border-strong px-5 text-sm font-medium text-ink"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PUT',
        authMode: 'customer',
        body: JSON.stringify({ fullName, phone }),
      });
      setCustomerProfile(res.user);
      showToast('Profile updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        authMode: 'customer',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password update failed.', 'error');
    }
  };

  const addAddress = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/auth/addresses', {
        method: 'POST',
        authMode: 'customer',
        body: JSON.stringify({
          label: addrLabel,
          fullName,
          phone,
          provinceId: addrProv,
          cityId: addrCity,
          zoneId: addrZone,
          completeAddress: addrStreet,
          postalCode: addrPostal,
        }),
      });
      setCustomerProfile(res.user);
      setAddrStreet('');
      setAddrPostal('');
      showToast('Address saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save address.', 'error');
    }
  };

  const deleteAddress = async (id: string) => {
    try {
      const res = await apiFetch<{ user: PublicUser }>(`/api/auth/addresses/${id}`, {
        method: 'DELETE',
        authMode: 'customer',
      });
      setCustomerProfile(res.user);
      showToast('Address removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove address.', 'error');
    }
  };

  const cities = (storefront?.cities ?? []).filter((c) => c.provinceId === addrProv);
  const zones = (storefront?.deliveryZones ?? []).filter((z) => z.cityId === addrCity);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">My Account</h1>
          <p className="mt-1 text-sm text-ink-secondary">{customer.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="inline-flex h-10 items-center rounded-sm border border-border-strong px-4 text-xs font-medium text-ink hover:bg-surface"
          >
            My Orders
          </Link>
          <button
            type="button"
            onClick={() => void logoutCustomer()}
            className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-border-subtle px-4 text-xs font-medium text-ink-secondary hover:bg-surface hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        {/* Profile */}
        <section className="space-y-8">
          <form
            onSubmit={saveProfile}
            className="border border-border-subtle bg-surface-elevated p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-ink">Profile Details</h2>
            <div>
              <label className="block text-xs font-medium text-ink-secondary">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary">Phone</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <form
            onSubmit={changePassword}
            className="border border-border-subtle bg-surface-elevated p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-ink">Update Password</h2>
            <div>
              <label className="block text-xs font-medium text-ink-secondary">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-secondary">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-sm border border-border-strong px-5 text-xs font-semibold text-ink hover:bg-surface"
            >
              Change Password
            </button>
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="space-y-6">
          <div className="border border-border-subtle bg-surface-elevated p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Saved Addresses</h2>
            {customer.addresses.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">No saved addresses yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {customer.addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className="flex items-start justify-between gap-3 border-t border-border-subtle pt-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{addr.label}</p>
                      <p className="text-xs text-ink-secondary">{addr.completeAddress}</p>
                      <p className="text-xs text-ink-muted">{addr.postalCode}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label} address`}
                      className="text-ink-muted hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={addAddress} className="mt-6 space-y-3 border-t border-border-subtle pt-5">
              <h3 className="text-xs font-semibold text-ink">Add New Address</h3>
              <input
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (e.g. Home, Office)"
                className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  required
                  value={addrProv}
                  onChange={(e) => {
                    setAddrProv(e.target.value);
                    setAddrCity('');
                    setAddrZone('');
                  }}
                  className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                >
                  <option value="">Province...</option>
                  {(storefront?.provinces ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  disabled={!addrProv}
                  value={addrCity}
                  onChange={(e) => {
                    setAddrCity(e.target.value);
                    setAddrZone('');
                  }}
                  className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                >
                  <option value="">City...</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <select
                required
                disabled={!addrCity}
                value={addrZone}
                onChange={(e) => setAddrZone(e.target.value)}
                className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              >
                <option value="">Delivery zone...</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.areaName}
                  </option>
                ))}
              </select>
              <input
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Complete street address"
                className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <input
                value={addrPostal}
                onChange={(e) => setAddrPostal(e.target.value)}
                placeholder="Postal code (optional)"
                className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <button
                type="submit"
                className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                Save Address
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

export function MyOrdersPage() {
  const { customer, storefront } = useStore();
  const symbol = storefront?.storeSettings.currencySymbol || 'Rs';

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Guest Order Tracking lookup
  const [trackNumber, setTrackNumber] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    if (!customer) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ orders: OrderRecord[] }>('/api/orders/mine', {
          authMode: 'customer',
        });
        if (active) setOrders(res.orders);
      } catch {
        // Ignore
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [customer]);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await apiFetch<{ order: OrderRecord }>(
        `/api/orders/track/${encodeURIComponent(trackNumber.trim())}?email=${encodeURIComponent(trackEmail.trim())}`,
      );
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-border-subtle pb-6">
        <h1 className="font-display text-3xl font-semibold text-ink">My Orders &amp; Tracking</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Track status updates from Pending through Confirmed, Processing, Dispatched, and Delivered.
        </p>
      </div>

      {/* Order Lookup Form (always accessible for guest checkouts) */}
      <form
        onSubmit={handleTrack}
        className="mt-8 grid gap-3 border border-border-subtle bg-surface-elevated p-5 sm:grid-cols-[1fr_1fr_auto]"
      >
        <input
          required
          value={trackNumber}
          onChange={(e) => setTrackNumber(e.target.value)}
          placeholder="Order number (e.g. KA-261224-XXXXXX)"
          className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
        />
        <input
          type="email"
          required
          value={trackEmail}
          onChange={(e) => setTrackEmail(e.target.value)}
          placeholder="Email used at checkout"
          className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
        />
        <button
          type="submit"
          className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white hover:bg-accent-hover whitespace-nowrap"
        >
          Track Order
        </button>
      </form>

      {trackError && <p className="mt-3 text-xs font-medium text-red-700">{trackError}</p>}

      {trackedOrder && (
        <div className="mt-6 border border-accent/40 bg-surface-elevated p-6">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-display text-base font-semibold text-ink tabular-nums">
                {trackedOrder.orderNumber}
              </p>
              <p className="text-xs text-ink-muted">
                Placed {formatShortDate(trackedOrder.createdAt)} · {trackedOrder.delivery.cityName}
              </p>
            </div>
            <p className="tabular-nums text-sm font-semibold text-ink">
              {formatPkr(trackedOrder.pricing.totalPayablePkr, symbol)}
            </p>
          </div>
          <OrderTimeline status={trackedOrder.status} />
          <div className="mt-4 space-y-1 text-xs text-ink-secondary">
            {trackedOrder.items.map((i) => (
              <p key={`${i.productId}-${i.variantId}`}>
                {i.quantity} × {i.productName} ({i.colorName}) —{' '}
                {formatPkr(i.lineSubtotalPkr, symbol)}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Authenticated Customer History */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-semibold text-ink">Order History</h2>
        {!customer ? (
          <p className="mt-3 text-sm text-ink-secondary">
            <Link to="/login" className="font-semibold text-accent underline underline-offset-4">
              Sign in
            </Link>{' '}
            to view all orders linked to your customer account.
          </p>
        ) : loading ? (
          <p className="mt-3 text-sm text-ink-muted">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="mt-3 text-sm text-ink-secondary">You have not placed any orders yet.</p>
        ) : (
          <div className="mt-5 space-y-5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="border border-border-subtle bg-surface-elevated p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      to={`/order-confirmation/${order.orderNumber}`}
                      state={{ order }}
                      className="font-display text-base font-semibold text-ink hover:text-accent tabular-nums"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {formatShortDate(order.createdAt)} · {order.delivery.cityName},{' '}
                      {order.delivery.provinceName} · {order.payment.methodLabel}
                    </p>
                  </div>
                  <p className="tabular-nums text-sm font-semibold text-ink">
                    {formatPkr(order.pricing.totalPayablePkr, symbol)}
                  </p>
                </div>
                <OrderTimeline status={order.status} />
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-secondary">
                  {order.items.map((i) => (
                    <span key={`${i.productId}-${i.variantId}`}>
                      {i.quantity}× {i.productName} ({i.colorName})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { storefront, wishlist } = useStore();
  const items = (storefront?.products ?? []).filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="border-b border-border-subtle pb-6">
        <h1 className="font-display text-3xl font-semibold text-ink">Wishlist</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {items.length} saved {items.length === 1 ? 'appliance' : 'appliances'}.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-sm text-ink-secondary">Your wishlist is currently empty.</p>
          <Link
            to="/shop"
            className="mt-6 inline-flex h-11 items-center rounded-sm bg-accent px-6 text-sm font-medium text-white"
          >
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
