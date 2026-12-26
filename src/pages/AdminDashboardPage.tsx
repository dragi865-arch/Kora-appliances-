import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Download,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Package,
  Percent,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, getAdminToken } from '../lib/api';
import { formatPkr, formatShortDate } from '../lib/format';
import type {
  Category,
  City,
  DeliveryZone,
  NewsletterSubscriber,
  OrderRecord,
  OrderStatus,
  Product,
  ProductColorVariant,
  Promotion,
  Province,
  PublicUser,
  StoreSettings,
  TaxSettings,
} from '../types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'delivery'
  | 'tax'
  | 'customers'
  | 'newsletter'
  | 'settings';

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export function AdminDashboardPage() {
  const { admin, logoutAdmin, refreshStorefront, showToast } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [busy, setBusy] = useState(false);

  // Overview
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>([]);

  // Products & Categories
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);

  // New Category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatSingular, setNewCatSingular] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<'refrigeration' | 'cooking' | 'small'>('small');

  // Orders
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');

  // Delivery
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [newProvName, setNewProvName] = useState('');
  const [newCityProvId, setNewCityProvId] = useState('');
  const [newCityName, setNewCityName] = useState('');
  const [newZoneProvId, setNewZoneProvId] = useState('');
  const [newZoneCityId, setNewZoneCityId] = useState('');
  const [newZoneArea, setNewZoneArea] = useState('');
  const [newZoneRate, setNewZoneRate] = useState('');

  // Tax
  const [tax, setTax] = useState<TaxSettings | null>(null);

  // Customers
  const [customers, setCustomers] = useState<
    (PublicUser & { orderCount: number; totalSpentPkr: number })[]
  >([]);

  // Newsletter
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);

  // Settings & Promotions
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    if (!admin) {
      navigate('/admin/login', { replace: true });
    }
  }, [admin, navigate]);

  const loadTab = useCallback(async (target: AdminTab) => {
    if (!getAdminToken()) return;
    setBusy(true);
    try {
      if (target === 'overview') {
        const res = await apiFetch<{ stats: Record<string, number>; recentOrders: OrderRecord[] }>(
          '/api/admin/overview',
          { authMode: 'admin' },
        );
        setStats(res.stats);
        setRecentOrders(res.recentOrders);
      } else if (target === 'products' || target === 'categories') {
        const res = await apiFetch<{ products: Product[]; categories: Category[] }>(
          '/api/admin/products',
          { authMode: 'admin' },
        );
        setProducts(res.products);
        setCategories(res.categories);
      } else if (target === 'orders') {
        const params = new URLSearchParams();
        if (orderFilter !== 'all') params.set('status', orderFilter);
        if (orderSearch.trim()) params.set('q', orderSearch.trim());
        const res = await apiFetch<{ orders: OrderRecord[] }>(
          `/api/admin/orders?${params.toString()}`,
          { authMode: 'admin' },
        );
        setOrders(res.orders);
      } else if (target === 'delivery') {
        const res = await apiFetch<{
          provinces: Province[];
          cities: City[];
          zones: DeliveryZone[];
        }>('/api/admin/delivery', { authMode: 'admin' });
        setProvinces(res.provinces);
        setCities(res.cities);
        setZones(res.zones);
      } else if (target === 'tax') {
        const res = await apiFetch<{ taxSettings: TaxSettings }>('/api/admin/tax', {
          authMode: 'admin',
        });
        setTax(res.taxSettings);
      } else if (target === 'customers') {
        const res = await apiFetch<{
          customers: (PublicUser & { orderCount: number; totalSpentPkr: number })[];
        }>('/api/admin/customers', { authMode: 'admin' });
        setCustomers(res.customers);
      } else if (target === 'newsletter') {
        const res = await apiFetch<{ subscribers: NewsletterSubscriber[] }>(
          '/api/admin/newsletter',
          { authMode: 'admin' },
        );
        setSubscribers(res.subscribers);
      } else if (target === 'settings') {
        const res = await apiFetch<{ storeSettings: StoreSettings; promotions: Promotion[] }>(
          '/api/admin/settings',
          { authMode: 'admin' },
        );
        setSettings(res.storeSettings);
        setPromotions(res.promotions);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    } finally {
      setBusy(false);
    }
  }, [orderFilter, orderSearch, showToast]);

  useEffect(() => {
    if (admin) {
      void loadTab(tab);
    }
  }, [admin, tab, loadTab]);

  if (!admin) return null;

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: Tag },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'delivery', label: 'Delivery', icon: MapPin },
    { id: 'tax', label: 'Tax (9%)', icon: Percent },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'newsletter', label: 'Newsletter', icon: Mail },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // --- Product Handlers ---
  const saveProductEdit = async (product: Product) => {
    try {
      await apiFetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        authMode: 'admin',
        body: JSON.stringify({
          name: product.name,
          categorySlug: product.categorySlug,
          pricePkr: Number(product.pricePkr),
          shortDescription: product.shortDescription,
          description: product.description,
          imageUrl: product.imageUrl,
          specifications: product.specifications,
          variants: product.variants,
          isFeatured: product.isFeatured,
          isBestSeller: product.isBestSeller,
          isArchived: product.isArchived,
        }),
      });
      setEditingProduct(null);
      await loadTab('products');
      await refreshStorefront();
      showToast('Product saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save product.', 'error');
    }
  };

  const quickToggleProductFlag = async (
    product: Product,
    field: 'isFeatured' | 'isBestSeller' | 'isArchived',
  ) => {
    try {
      await apiFetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        authMode: 'admin',
        body: JSON.stringify({ [field]: !product[field] }),
      });
      await loadTab('products');
      await refreshStorefront();
      showToast('Updated product flag.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const verifyAllProductStock = async (product: Product) => {
    const updatedVariants = product.variants.map((v) => ({ ...v, stockVerified: true }));
    await saveProductEdit({ ...product, variants: updatedVariants });
  };

  const createNewProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name') || '');
    const catSlug = String(form.get('categorySlug') || categories[0]?.slug || '');
    const pricePkr = Number(form.get('pricePkr') || 0);
    const shortDescription = String(form.get('shortDescription') || '');
    const description = String(form.get('description') || shortDescription);
    const colorName = String(form.get('colorName') || 'Brushed Steel');
    const colorHex = String(form.get('colorHex') || '#B7B9B6');
    const stockQty = Number(form.get('stockQty') || 0);

    try {
      await apiFetch('/api/admin/products', {
        method: 'POST',
        authMode: 'admin',
        body: JSON.stringify({
          name,
          categorySlug: catSlug,
          pricePkr,
          shortDescription,
          description,
          specifications: [{ label: 'Voltage', value: '220–240V / 50Hz' }],
          variants: [
            {
              colorName,
              colorHex,
              sku: `KA-${Date.now().toString().slice(-4)}`,
              stockQty,
              stockVerified: true,
            },
          ],
        }),
      });
      setCreatingProduct(false);
      await loadTab('products');
      await refreshStorefront();
      showToast('New product added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create product.', 'error');
    }
  };

  // --- Delivery Handlers ---
  const updateZone = async (zone: DeliveryZone, patch: Partial<DeliveryZone>) => {
    try {
      await apiFetch(`/api/admin/delivery/zones/${zone.id}`, {
        method: 'PUT',
        authMode: 'admin',
        body: JSON.stringify(patch),
      });
      await loadTab('delivery');
      await refreshStorefront();
      showToast('Delivery zone updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Zone update failed.', 'error');
    }
  };

  // --- CSV Export ---
  const exportNewsletterCsv = async () => {
    const token = getAdminToken();
    if (!token) return;
    const res = await fetch('/api/admin/newsletter/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      showToast('Unable to export subscribers.', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'newsletter-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink lg:grid lg:grid-cols-[240px_1fr]">
      {/* Sidebar */}
      <aside className="border-b border-border-subtle bg-surface lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
          <Link to="/" className="font-display text-base font-bold text-ink">
            Kora Admin
          </Link>
          <span className="text-[11px] text-ink-muted">Protected</span>
        </div>

        <nav className="no-scrollbar flex gap-1 overflow-x-auto p-3 lg:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex h-10 shrink-0 items-center gap-2.5 rounded-sm px-3 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-accent text-white'
                    : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-border-subtle p-4 lg:block space-y-2">
          <p className="truncate text-xs text-ink-muted">{admin.email}</p>
          <Link
            to="/"
            className="block text-xs font-medium text-accent underline underline-offset-4"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={() => {
              void logoutAdmin();
              navigate('/admin/login');
            }}
            className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="p-5 sm:p-8 lg:p-10">
        {busy && <p className="mb-4 text-xs text-ink-muted">Refreshing data...</p>}

        {/* A. OVERVIEW */}
        {tab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Dashboard Overview
                </h1>
                <p className="mt-1 text-sm text-ink-secondary">
                  Manage catalogue pricing, inventory verification, Pakistani delivery rates, tax, and orders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void logoutAdmin();
                  navigate('/admin/login');
                }}
                className="text-xs font-medium text-ink-secondary underline lg:hidden"
              >
                Sign Out
              </button>
            </div>

            {((stats.unverifiedProducts ?? 0) > 0 || (stats.unconfiguredZones ?? 0) > 0) && (
              <div className="border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 space-y-1">
                <p className="font-semibold">Pre-launch verification required</p>
                {(stats.unverifiedProducts ?? 0) > 0 && (
                  <p className="text-xs">
                    {stats.unverifiedProducts} products have initial stock pending verification. Review and verify counts in{' '}
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="font-semibold underline"
                    >
                      Products
                    </button>
                    .
                  </p>
                )}
                {(stats.unconfiguredZones ?? 0) > 0 && (
                  <p className="text-xs">
                    {stats.unconfiguredZones} Pakistani delivery zones do not have a PKR delivery fee yet. Orders cannot confirm for those zones until configured in{' '}
                    <button
                      type="button"
                      onClick={() => setTab('delivery')}
                      className="font-semibold underline"
                    >
                      Delivery
                    </button>
                    .
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Total Orders', value: String(stats.totalOrders ?? 0) },
                { label: 'Total Revenue', value: formatPkr(stats.totalRevenuePkr ?? 0) },
                { label: 'Pending Orders', value: String(stats.pendingOrders ?? 0) },
                { label: 'Confirmed Orders', value: String(stats.confirmedOrders ?? 0) },
                { label: 'Completed Orders', value: String(stats.completedOrders ?? 0) },
                { label: 'Active Products', value: String(stats.totalProducts ?? 0) },
                { label: 'Low-Stock Products', value: String(stats.lowStockProducts ?? 0) },
                { label: 'Newsletter Subscribers', value: String(stats.subscriberCount ?? 0) },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-border-subtle bg-surface-elevated p-5">
                  <p className="text-xs text-ink-muted">{kpi.label}</p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Recent Orders</h2>
              {recentOrders.length === 0 ? (
                <p className="mt-3 text-sm text-ink-secondary">No orders placed yet.</p>
              ) : (
                <div className="mt-3 overflow-x-auto border border-border-subtle bg-surface-elevated">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border-subtle bg-surface text-xs text-ink-muted">
                      <tr>
                        <th className="px-4 py-3">Order #</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">City</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 tabular-nums font-medium">{o.orderNumber}</td>
                          <td className="px-4 py-3">{o.customer.fullName}</td>
                          <td className="px-4 py-3 text-ink-secondary">{o.delivery.cityName}</td>
                          <td className="px-4 py-3">{o.status}</td>
                          <td className="px-4 py-3 text-right tabular-nums font-medium">
                            {formatPkr(o.pricing.totalPayablePkr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* B. PRODUCTS */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink">Product Management</h1>
                <p className="mt-1 text-sm text-ink-secondary">
                  Edit PKR prices, manage colour variants, verify stock, and manually designate Featured or Best Seller items.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreatingProduct((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-sm bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            </div>

            {creatingProduct && (
              <form
                onSubmit={createNewProduct}
                className="border border-border-subtle bg-surface-elevated p-5 space-y-4"
              >
                <h2 className="font-semibold text-sm text-ink">New Appliance</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    name="name"
                    required
                    placeholder="Product Name"
                    className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                  />
                  <select
                    name="categorySlug"
                    className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    name="pricePkr"
                    type="number"
                    required
                    min="1"
                    placeholder="Price (PKR)"
                    className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm tabular-nums"
                  />
                  <input
                    name="colorName"
                    required
                    placeholder="Initial Colour Name"
                    className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                  />
                  <input
                    name="colorHex"
                    type="color"
                    defaultValue="#2A2A2A"
                    className="h-10 w-full rounded-sm border border-border-subtle bg-canvas p-1"
                  />
                  <input
                    name="stockQty"
                    type="number"
                    min="0"
                    defaultValue="0"
                    placeholder="Initial Stock Qty"
                    className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm tabular-nums"
                  />
                </div>
                <input
                  name="shortDescription"
                  required
                  placeholder="Short description"
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="h-9 rounded-sm bg-accent px-4 text-xs font-semibold text-white"
                  >
                    Create Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatingProduct(false)}
                    className="h-9 rounded-sm border border-border-subtle px-4 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto border border-border-subtle bg-surface-elevated">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-subtle bg-surface text-xs text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price (PKR)</th>
                    <th className="px-4 py-3">Colours / Stock</th>
                    <th className="px-4 py-3">Flags</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {products.map((p) => {
                    const unverified = p.variants.some((v) => !v.stockVerified);
                    return (
                      <tr key={p.id} className={p.isArchived ? 'opacity-50' : ''}>
                        <td className="px-4 py-3 font-medium text-ink">
                          {p.name}
                          {p.isArchived && (
                            <span className="ml-2 text-xs text-ink-muted">(Archived)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">{p.categoryName}</td>
                        <td className="px-4 py-3 tabular-nums font-medium">
                          {formatPkr(p.pricePkr)}
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-secondary">
                          {p.variants.map((v) => `${v.colorName} (${v.stockQty})`).join(', ')}
                          {unverified && (
                            <button
                              type="button"
                              onClick={() => void verifyAllProductStock(p)}
                              className="ml-2 font-semibold text-amber-800 underline"
                            >
                              Verify Stock
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void quickToggleProductFlag(p, 'isBestSeller')}
                            className={
                              p.isBestSeller ? 'font-semibold text-accent underline' : 'text-ink-muted'
                            }
                          >
                            {p.isBestSeller ? 'Best Seller' : '+ Best Seller'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void quickToggleProductFlag(p, 'isFeatured')}
                            className={
                              p.isFeatured ? 'font-semibold text-accent underline' : 'text-ink-muted'
                            }
                          >
                            {p.isFeatured ? 'Featured' : '+ Featured'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(JSON.parse(JSON.stringify(p)) as Product)}
                            className="text-xs font-semibold text-accent hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void quickToggleProductFlag(p, 'isArchived')}
                            className="text-xs text-ink-muted hover:text-red-700"
                          >
                            {p.isArchived ? 'Restore' : 'Archive'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Product Editor Modal */}
            {editingProduct && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
                <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm bg-canvas p-6 shadow-2xl space-y-5">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                    <h2 className="font-display text-lg font-semibold text-ink">
                      Edit {editingProduct.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs text-ink-muted hover:text-ink"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-ink-muted">Name</label>
                      <input
                        value={editingProduct.name}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, name: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-ink-muted">Base Price (PKR)</label>
                      <input
                        type="number"
                        min="1"
                        value={editingProduct.pricePkr}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            pricePkr: Number(e.target.value),
                          })
                        }
                        className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-surface-elevated px-3 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-ink-muted">Description</label>
                    <textarea
                      rows={3}
                      value={editingProduct.description}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, description: e.target.value })
                      }
                      className="mt-1 w-full rounded-sm border border-border-subtle bg-surface-elevated p-3 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-ink">Colour Variants &amp; Stock</h3>
                      <button
                        type="button"
                        onClick={() => {
                          const newVar: ProductColorVariant = {
                            id: `var-${crypto.randomUUID().slice(0, 6)}`,
                            colorName: 'New Colour',
                            colorHex: '#888888',
                            sku: `KA-${Date.now().toString().slice(-4)}`,
                            stockQty: 0,
                            stockVerified: false,
                          };
                          setEditingProduct({
                            ...editingProduct,
                            variants: [...editingProduct.variants, newVar],
                          });
                        }}
                        className="text-xs font-medium text-accent underline"
                      >
                        + Add Colour
                      </button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {editingProduct.variants.map((v, idx) => (
                        <div
                          key={v.id}
                          className="grid grid-cols-[1fr_42px_72px_auto_auto] items-center gap-2 border border-border-subtle bg-surface-elevated p-2"
                        >
                          <input
                            value={v.colorName}
                            onChange={(e) => {
                              const next = [...editingProduct.variants];
                              next[idx] = { ...v, colorName: e.target.value };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="h-9 rounded-sm border border-border-subtle bg-canvas px-2 text-xs"
                          />
                          <input
                            type="color"
                            value={v.colorHex}
                            onChange={(e) => {
                              const next = [...editingProduct.variants];
                              next[idx] = { ...v, colorHex: e.target.value };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="h-9 w-full rounded-sm border border-border-subtle"
                          />
                          <input
                            type="number"
                            min="0"
                            value={v.stockQty}
                            onChange={(e) => {
                              const next = [...editingProduct.variants];
                              next[idx] = { ...v, stockQty: Number(e.target.value) };
                              setEditingProduct({ ...editingProduct, variants: next });
                            }}
                            className="h-9 rounded-sm border border-border-subtle bg-canvas px-2 text-xs tabular-nums"
                          />
                          <label className="flex items-center gap-1 text-[11px] text-ink-secondary">
                            <input
                              type="checkbox"
                              checked={v.stockVerified}
                              onChange={(e) => {
                                const next = [...editingProduct.variants];
                                next[idx] = { ...v, stockVerified: e.target.checked };
                                setEditingProduct({ ...editingProduct, variants: next });
                              }}
                            />
                            Verified
                          </label>
                          {editingProduct.variants.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove colour variant"
                              onClick={() => {
                                setEditingProduct({
                                  ...editingProduct,
                                  variants: editingProduct.variants.filter((x) => x.id !== v.id),
                                });
                              }}
                              className="p-1 text-ink-muted hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 border-t border-border-subtle pt-4">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="h-10 rounded-sm border border-border-subtle px-5 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveProductEdit(editingProduct)}
                      className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* C. CATEGORIES */}
        {tab === 'categories' && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-semibold text-ink">Category Management</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiFetch('/api/admin/categories', {
                    method: 'POST',
                    authMode: 'admin',
                    body: JSON.stringify({
                      name: newCatName,
                      singularName: newCatSingular || newCatName,
                      description: newCatDesc,
                      group: newCatGroup,
                    }),
                  });
                  setNewCatName('');
                  setNewCatSingular('');
                  setNewCatDesc('');
                  await loadTab('categories');
                  await refreshStorefront();
                  showToast('Category added.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Failed.', 'error');
                }
              }}
              className="grid gap-3 border border-border-subtle bg-surface-elevated p-5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <input
                value={newCatSingular}
                onChange={(e) => setNewCatSingular(e.target.value)}
                placeholder="Singular label"
                className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <select
                value={newCatGroup}
                onChange={(e) => setNewCatGroup(e.target.value as 'refrigeration' | 'cooking' | 'small')}
                className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              >
                <option value="refrigeration">Refrigeration</option>
                <option value="cooking">Cooking</option>
                <option value="small">Small Kitchen</option>
              </select>
              <input
                required
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short description"
                className="h-10 rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
              />
              <button
                type="submit"
                className="h-10 rounded-sm bg-accent text-xs font-semibold text-white"
              >
                Add Category
              </button>
            </form>

            <div className="divide-y divide-border-subtle border border-border-subtle bg-surface-elevated">
              {categories.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-ink">
                      {c.name}{' '}
                      <span className="font-normal text-xs text-ink-muted">({c.group})</span>
                    </p>
                    <p className="text-xs text-ink-secondary">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/categories/${c.id}`, {
                        method: 'PUT',
                        authMode: 'admin',
                        body: JSON.stringify({ isArchived: !c.isArchived }),
                      });
                      await loadTab('categories');
                      await refreshStorefront();
                    }}
                    className="text-xs text-ink-secondary underline"
                  >
                    {c.isArchived ? 'Restore' : 'Archive'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* D. ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
              <h1 className="font-display text-2xl font-semibold text-ink">Order Management</h1>
              <div className="flex flex-wrap gap-2">
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, city"
                  className="h-10 rounded-sm border border-border-subtle bg-surface-elevated px-3 text-xs"
                />
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="h-10 rounded-sm border border-border-subtle bg-surface-elevated px-3 text-xs"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void loadTab('orders')}
                  className="h-10 rounded-sm bg-accent px-4 text-xs font-medium text-white"
                >
                  Apply
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-ink-secondary">No matching orders found.</p>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-border-subtle bg-surface-elevated p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-base font-semibold tabular-nums text-ink">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {order.customer.fullName} · {order.customer.phone} · {order.customer.email}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {order.delivery.completeAddress}, {order.delivery.areaName},{' '}
                          {order.delivery.cityName}, {order.delivery.provinceName}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="tabular-nums text-sm font-semibold text-ink">
                          {formatPkr(order.pricing.totalPayablePkr)}
                        </span>
                        <select
                          value={order.status}
                          onChange={async (e) => {
                            await apiFetch(`/api/admin/orders/${order.id}/status`, {
                              method: 'PATCH',
                              authMode: 'admin',
                              body: JSON.stringify({ status: e.target.value }),
                            });
                            await loadTab('orders');
                            showToast(`Updated ${order.orderNumber} status.`);
                          }}
                          className="h-9 rounded-sm border border-border-strong bg-canvas px-2.5 text-xs font-medium"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="border-t border-border-subtle pt-3 text-xs text-ink-secondary flex flex-wrap gap-x-5 gap-y-1">
                      {order.items.map((item) => (
                        <span key={`${item.productId}-${item.variantId}`}>
                          {item.quantity}× {item.productName} ({item.colorName}) —{' '}
                          {formatPkr(item.lineSubtotalPkr)}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      Subtotal: {formatPkr(order.pricing.productSubtotalPkr)} · Delivery:{' '}
                      {formatPkr(order.pricing.deliveryChargePkr)} · Tax ({order.pricing.taxRatePercent}%):{' '}
                      {formatPkr(order.pricing.taxAmountPkr)} · Payment: {order.payment.methodLabel}
                      {order.payment.referenceCode ? ` (Ref: ${order.payment.referenceCode})` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* E. DELIVERY MANAGEMENT */}
        {tab === 'delivery' && (
          <div className="space-y-8">
            <div className="border-b border-border-subtle pb-5">
              <h1 className="font-display text-2xl font-semibold text-ink">
                Delivery Rate Management (Pakistan)
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Set exact PKR delivery charges for each location. Unconfigured zones remain blocked at checkout until a rate is entered.
              </p>
            </div>

            <div className="overflow-x-auto border border-border-subtle bg-surface-elevated">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border-subtle bg-surface text-xs text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Province / City</th>
                    <th className="px-4 py-3">Area / Zone</th>
                    <th className="px-4 py-3">Fee (PKR)</th>
                    <th className="px-4 py-3">Est. Days</th>
                    <th className="px-4 py-3">Options</th>
                    <th className="px-4 py-3 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {zones.map((z) => {
                    const prov = provinces.find((p) => p.id === z.provinceId)?.name ?? '';
                    const city = cities.find((c) => c.id === z.cityId)?.name ?? '';
                    return (
                      <tr key={z.id} className={!z.isEnabled ? 'opacity-50' : ''}>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-semibold text-ink">{city}</span>
                          <br />
                          <span className="text-ink-muted">{prov}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-secondary">{z.areaName}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            placeholder="Unset"
                            defaultValue={z.ratePkr ?? ''}
                            id={`rate-${z.id}`}
                            className="h-9 w-28 rounded-sm border border-border-subtle bg-canvas px-2 text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            defaultValue={z.estimatedDays}
                            id={`days-${z.id}`}
                            className="h-9 w-36 rounded-sm border border-border-subtle bg-canvas px-2 text-xs"
                          />
                        </td>
                        <td className="px-4 py-3 text-xs space-x-3 whitespace-nowrap">
                          <label className="inline-flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={z.isEnabled}
                              onChange={(e) => void updateZone(z, { isEnabled: e.target.checked })}
                            />
                            Enabled
                          </label>
                          <label className="inline-flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={z.requiresManualApproval}
                              onChange={(e) =>
                                void updateZone(z, { requiresManualApproval: e.target.checked })
                              }
                            />
                            Manual approval
                          </label>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              const rateEl = document.getElementById(
                                `rate-${z.id}`,
                              ) as HTMLInputElement | null;
                              const daysEl = document.getElementById(
                                `days-${z.id}`,
                              ) as HTMLInputElement | null;
                              const rawRate = rateEl?.value.trim() ?? '';
                              void updateZone(z, {
                                ratePkr: rawRate === '' ? null : Number(rawRate),
                                estimatedDays: daysEl?.value.trim() || z.estimatedDays,
                              });
                            }}
                            className="h-8 rounded-sm bg-accent px-3 text-xs font-medium text-white"
                          >
                            Save Fee
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add Province / City / Zone */}
            <div className="grid gap-6 lg:grid-cols-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/admin/delivery/provinces', {
                    method: 'POST',
                    authMode: 'admin',
                    body: JSON.stringify({ name: newProvName }),
                  });
                  setNewProvName('');
                  await loadTab('delivery');
                  await refreshStorefront();
                  showToast('Province added.');
                }}
                className="border border-border-subtle bg-surface-elevated p-5 space-y-3"
              >
                <h2 className="text-xs font-semibold text-ink">Add Province</h2>
                <input
                  required
                  value={newProvName}
                  onChange={(e) => setNewProvName(e.target.value)}
                  placeholder="Province name"
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                />
                <button type="submit" className="h-9 rounded-sm bg-accent px-4 text-xs font-medium text-white">
                  Add Province
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/admin/delivery/cities', {
                    method: 'POST',
                    authMode: 'admin',
                    body: JSON.stringify({ provinceId: newCityProvId, name: newCityName }),
                  });
                  setNewCityName('');
                  await loadTab('delivery');
                  await refreshStorefront();
                  showToast('City added.');
                }}
                className="border border-border-subtle bg-surface-elevated p-5 space-y-3"
              >
                <h2 className="text-xs font-semibold text-ink">Add City</h2>
                <select
                  required
                  value={newCityProvId}
                  onChange={(e) => setNewCityProvId(e.target.value)}
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                >
                  <option value="">Select province...</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={newCityName}
                  onChange={(e) => setNewCityName(e.target.value)}
                  placeholder="City name"
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                />
                <button type="submit" className="h-9 rounded-sm bg-accent px-4 text-xs font-medium text-white">
                  Add City
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/admin/delivery/zones', {
                    method: 'POST',
                    authMode: 'admin',
                    body: JSON.stringify({
                      provinceId: newZoneProvId,
                      cityId: newZoneCityId,
                      areaName: newZoneArea,
                      ratePkr: newZoneRate.trim() === '' ? null : Number(newZoneRate),
                    }),
                  });
                  setNewZoneArea('');
                  setNewZoneRate('');
                  await loadTab('delivery');
                  await refreshStorefront();
                  showToast('Delivery zone added.');
                }}
                className="border border-border-subtle bg-surface-elevated p-5 space-y-3"
              >
                <h2 className="text-xs font-semibold text-ink">Add Delivery Zone</h2>
                <select
                  required
                  value={newZoneProvId}
                  onChange={(e) => {
                    setNewZoneProvId(e.target.value);
                    setNewZoneCityId('');
                  }}
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                >
                  <option value="">Province...</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={newZoneCityId}
                  onChange={(e) => setNewZoneCityId(e.target.value)}
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                >
                  <option value="">City...</option>
                  {cities
                    .filter((c) => c.provinceId === newZoneProvId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <input
                  required
                  value={newZoneArea}
                  onChange={(e) => setNewZoneArea(e.target.value)}
                  placeholder="Area / locality name"
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                />
                <input
                  type="number"
                  min="0"
                  value={newZoneRate}
                  onChange={(e) => setNewZoneRate(e.target.value)}
                  placeholder="Fee PKR (blank = unset)"
                  className="h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm tabular-nums"
                />
                <button type="submit" className="h-9 rounded-sm bg-accent px-4 text-xs font-medium text-white">
                  Add Zone
                </button>
              </form>
            </div>
          </div>
        )}

        {/* F. TAX MANAGEMENT */}
        {tab === 'tax' && tax && (
          <div className="max-w-xl space-y-6">
            <h1 className="font-display text-2xl font-semibold text-ink">Tax Management</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/tax', {
                  method: 'PUT',
                  authMode: 'admin',
                  body: JSON.stringify({
                    ratePercent: Number(tax.ratePercent),
                    includeDeliveryInTax: tax.includeDeliveryInTax,
                    label: tax.label,
                    legalNotice: tax.legalNotice,
                  }),
                });
                await refreshStorefront();
                showToast('Tax configuration saved.');
              }}
              className="border border-border-subtle bg-surface-elevated p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-ink-secondary">
                  Tax Percentage (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="50"
                  required
                  value={tax.ratePercent}
                  onChange={(e) => {
                    const nextRate = Number(e.target.value);
                    setTax({ ...tax, ratePercent: nextRate, label: `Tax (${nextRate}%)` });
                  }}
                  className="mt-1 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-secondary">Display Label</label>
                <input
                  required
                  value={tax.label}
                  onChange={(e) => setTax({ ...tax, label: e.target.value })}
                  className="mt-1 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                />
              </div>
              <label className="flex items-start gap-2 text-sm text-ink-secondary">
                <input
                  type="checkbox"
                  checked={tax.includeDeliveryInTax}
                  onChange={(e) => setTax({ ...tax, includeDeliveryInTax: e.target.checked })}
                  className="mt-1 accent-accent"
                />
                <span>Include delivery charges in taxable subtotal (disabled by default).</span>
              </label>
              <div>
                <label className="block text-xs font-medium text-ink-secondary">
                  Compliance Disclaimer Note
                </label>
                <textarea
                  rows={3}
                  value={tax.legalNotice}
                  onChange={(e) => setTax({ ...tax, legalNotice: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-border-subtle bg-canvas p-3 text-xs"
                />
              </div>
              <button
                type="submit"
                className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white"
              >
                Save Tax Settings
              </button>
            </form>
          </div>
        )}

        {/* G. CUSTOMERS */}
        {tab === 'customers' && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-semibold text-ink">Customer Management</h1>
            {customers.length === 0 ? (
              <p className="text-sm text-ink-secondary">No registered customers yet.</p>
            ) : (
              <div className="overflow-x-auto border border-border-subtle bg-surface-elevated">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-subtle bg-surface text-xs text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email / Phone</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Total Spent</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-medium">{c.fullName}</td>
                        <td className="px-4 py-3 text-xs text-ink-secondary">
                          {c.email}
                          <br />
                          {c.phone}
                        </td>
                        <td className="px-4 py-3 tabular-nums">{c.orderCount}</td>
                        <td className="px-4 py-3 tabular-nums">{formatPkr(c.totalSpentPkr)}</td>
                        <td className="px-4 py-3 text-xs">{c.isActive ? 'Active' : 'Disabled'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/customers/${c.id}/status`, {
                                method: 'PATCH',
                                authMode: 'admin',
                                body: JSON.stringify({ isActive: !c.isActive }),
                              });
                              await loadTab('customers');
                            }}
                            className="text-xs font-medium text-accent underline"
                          >
                            {c.isActive ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* H. NEWSLETTER */}
        {tab === 'newsletter' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-5">
              <h1 className="font-display text-2xl font-semibold text-ink">
                Newsletter Subscribers
              </h1>
              <button
                type="button"
                onClick={() => void exportNewsletterCsv()}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-border-strong bg-surface-elevated px-4 text-xs font-semibold text-ink hover:bg-surface"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            {subscribers.length === 0 ? (
              <p className="text-sm text-ink-secondary">No subscribers yet.</p>
            ) : (
              <div className="overflow-x-auto border border-border-subtle bg-surface-elevated">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-subtle bg-surface text-xs text-ink-muted">
                    <tr>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Subscribed</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {subscribers.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-medium">{s.email}</td>
                        <td className="px-4 py-3 text-xs capitalize">{s.status}</td>
                        <td className="px-4 py-3 text-xs text-ink-muted">
                          {formatShortDate(s.subscribedAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/newsletter/${s.id}`, {
                                method: 'PATCH',
                                authMode: 'admin',
                                body: JSON.stringify({
                                  status: s.status === 'subscribed' ? 'unsubscribed' : 'subscribed',
                                }),
                              });
                              await loadTab('newsletter');
                            }}
                            className="text-xs font-medium text-accent underline"
                          >
                            {s.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* I. STORE SETTINGS & PROMOTIONS */}
        {tab === 'settings' && settings && (
          <div className="space-y-10 max-w-3xl">
            <h1 className="font-display text-2xl font-semibold text-ink">
              Store Settings &amp; Promotions
            </h1>

            {/* Store settings */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/admin/settings', {
                  method: 'PUT',
                  authMode: 'admin',
                  body: JSON.stringify(settings),
                });
                await refreshStorefront();
                showToast('Store settings saved.');
              }}
              className="border border-border-subtle bg-surface-elevated p-6 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-ink-secondary">Business Name</label>
                  <input
                    value={settings.businessName}
                    onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                    className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-ink-secondary">Currency Symbol</label>
                  <input
                    value={settings.currencySymbol}
                    onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                    className="mt-1 h-10 w-full rounded-sm border border-border-subtle bg-canvas px-3 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <input
                  type="checkbox"
                  checked={settings.guestCheckoutEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, guestCheckoutEnabled: e.target.checked })
                  }
                />
                Allow guest checkout
              </label>

              <div className="border-t border-border-subtle pt-4 space-y-3">
                <h2 className="text-xs font-semibold text-ink">Payment Methods</h2>
                {settings.paymentMethods.map((pm, idx) => (
                  <div key={pm.id} className="border border-border-subtle bg-canvas p-3 space-y-2">
                    <label className="flex items-center justify-between text-sm font-medium text-ink">
                      <span>{pm.label}</span>
                      <input
                        type="checkbox"
                        disabled={pm.id === 'online_payment' || pm.id === 'card'}
                        checked={pm.enabled}
                        onChange={(e) => {
                          const next = [...settings.paymentMethods];
                          next[idx] = { ...pm, enabled: e.target.checked };
                          setSettings({ ...settings, paymentMethods: next });
                        }}
                      />
                    </label>
                    {(pm.id === 'online_payment' || pm.id === 'card') && (
                      <p className="text-[11px] text-ink-muted">
                        Disabled until PAYMENT_GATEWAY_KEY and PAYMENT_GATEWAY_SECRET are configured on the server.
                      </p>
                    )}
                    {pm.id === 'bank_transfer' && pm.bankDetails && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          placeholder="Bank name"
                          value={pm.bankDetails.bankName}
                          onChange={(e) => {
                            const next = [...settings.paymentMethods];
                            next[idx] = {
                              ...pm,
                              bankDetails: { ...pm.bankDetails!, bankName: e.target.value },
                            };
                            setSettings({ ...settings, paymentMethods: next });
                          }}
                          className="h-9 rounded-sm border border-border-subtle bg-surface-elevated px-2.5 text-xs"
                        />
                        <input
                          placeholder="Account title"
                          value={pm.bankDetails.accountTitle}
                          onChange={(e) => {
                            const next = [...settings.paymentMethods];
                            next[idx] = {
                              ...pm,
                              bankDetails: { ...pm.bankDetails!, accountTitle: e.target.value },
                            };
                            setSettings({ ...settings, paymentMethods: next });
                          }}
                          className="h-9 rounded-sm border border-border-subtle bg-surface-elevated px-2.5 text-xs"
                        />
                        <input
                          placeholder="Account number"
                          value={pm.bankDetails.accountNumber}
                          onChange={(e) => {
                            const next = [...settings.paymentMethods];
                            next[idx] = {
                              ...pm,
                              bankDetails: { ...pm.bankDetails!, accountNumber: e.target.value },
                            };
                            setSettings({ ...settings, paymentMethods: next });
                          }}
                          className="h-9 rounded-sm border border-border-subtle bg-surface-elevated px-2.5 text-xs"
                        />
                        <input
                          placeholder="IBAN"
                          value={pm.bankDetails.iban}
                          onChange={(e) => {
                            const next = [...settings.paymentMethods];
                            next[idx] = {
                              ...pm,
                              bankDetails: { ...pm.bankDetails!, iban: e.target.value },
                            };
                            setSettings({ ...settings, paymentMethods: next });
                          }}
                          className="h-9 rounded-sm border border-border-subtle bg-surface-elevated px-2.5 text-xs"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="h-10 rounded-sm bg-accent px-5 text-xs font-semibold text-white"
              >
                Save Store Settings
              </button>
            </form>

            {/* Promotional Banners */}
            <section className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-ink">
                Homepage Promotional Banners
              </h2>
              {promotions.map((promo, idx) => (
                <div
                  key={promo.id}
                  className="border border-border-subtle bg-surface-elevated p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">{promo.title}</span>
                    <label className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={promo.isActive}
                        onChange={(e) => {
                          const next = [...promotions];
                          next[idx] = { ...promo, isActive: e.target.checked };
                          setPromotions(next);
                        }}
                      />
                      Active Offer
                    </label>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      placeholder="Banner badge text"
                      value={promo.badgeText}
                      onChange={(e) => {
                        const next = [...promotions];
                        next[idx] = { ...promo, badgeText: e.target.value };
                        setPromotions(next);
                      }}
                      className="h-9 rounded-sm border border-border-subtle bg-canvas px-3 text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      max="90"
                      placeholder="Discount % (optional)"
                      value={promo.discountPercent ?? ''}
                      onChange={(e) => {
                        const next = [...promotions];
                        next[idx] = {
                          ...promo,
                          discountPercent: e.target.value === '' ? null : Number(e.target.value),
                        };
                        setPromotions(next);
                      }}
                      className="h-9 rounded-sm border border-border-subtle bg-canvas px-3 text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/promotions/${promo.id}`, {
                          method: 'PUT',
                          authMode: 'admin',
                          body: JSON.stringify(promo),
                        });
                        await refreshStorefront();
                        showToast('Promotion updated.');
                      }}
                      className="h-9 rounded-sm bg-accent px-4 text-xs font-semibold text-white"
                    >
                      Save Banner
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
