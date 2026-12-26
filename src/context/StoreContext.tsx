import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, setAdminToken, setCustomerToken } from '../lib/api';
import type {
  CartItemInput,
  Product,
  PublicUser,
  StorefrontData,
} from '../types';

const GUEST_CART_KEY = 'kora_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'kora_guest_wishlist_v1';

function readGuestArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeGuestArray<T>(key: string, value: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface ToastState {
  message: string;
  tone: 'neutral' | 'error';
  id: number;
}

interface StoreContextValue {
  storefront: StorefrontData | null;
  loading: boolean;
  loadError: string | null;
  refreshStorefront: () => Promise<void>;

  cart: CartItemInput[];
  cartCount: number;
  cartSubtotalPkr: number;
  addToCart: (productId: string, variantId: string, quantity?: number) => { ok: boolean; error?: string };
  updateCartQty: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  customer: PublicUser | null;
  loginCustomer: (email: string, password: string) => Promise<PublicUser>;
  registerCustomer: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<PublicUser>;
  logoutCustomer: () => Promise<void>;
  setCustomerProfile: (user: PublicUser) => void;

  admin: PublicUser | null;
  loginAdmin: (email: string, password: string) => Promise<PublicUser>;
  setupAdmin: (data: { fullName: string; email: string; password: string }) => Promise<PublicUser>;
  logoutAdmin: () => Promise<void>;

  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: 'neutral' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItemInput[]>(() => readGuestArray<CartItemInput>(GUEST_CART_KEY));
  const [wishlist, setWishlist] = useState<string[]>(() => readGuestArray<string>(GUEST_WISHLIST_KEY));

  const [customer, setCustomer] = useState<PublicUser | null>(null);
  const [admin, setAdmin] = useState<PublicUser | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'neutral' | 'error' = 'neutral') => {
    const id = Date.now();
    setToast({ message, tone, id });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3400);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await apiFetch<StorefrontData>('/api/storefront');
      setStorefront(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load store catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Persist guest cart & wishlist
  useEffect(() => {
    if (!customer) {
      writeGuestArray(GUEST_CART_KEY, cart);
    } else {
      void apiFetch('/api/customer/cart', {
        method: 'PUT',
        authMode: 'customer',
        body: JSON.stringify({ items: cart }),
      }).catch(() => {});
    }
  }, [cart, customer]);

  useEffect(() => {
    if (!customer) {
      writeGuestArray(GUEST_WISHLIST_KEY, wishlist);
    } else {
      void apiFetch('/api/customer/wishlist', {
        method: 'PUT',
        authMode: 'customer',
        body: JSON.stringify({ productIds: wishlist }),
      }).catch(() => {});
    }
  }, [wishlist, customer]);

  const findProductAndVariant = useCallback(
    (productId: string, variantId: string) => {
      const product = storefront?.products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      return { product, variant };
    },
    [storefront],
  );

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity = 1) => {
      const { product, variant } = findProductAndVariant(productId, variantId);
      if (!product || !variant) {
        const msg = 'Please select an available colour first.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      if (variant.stockQty <= 0) {
        const msg = `${product.name} (${variant.colorName}) is currently out of stock.`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }

      let blocked = false;
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === productId && i.variantId === variantId);
        const currentQty = idx >= 0 ? prev[idx]!.quantity : 0;
        const desired = currentQty + quantity;
        if (desired > variant.stockQty) {
          blocked = true;
          return prev;
        }
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx]!, quantity: desired };
          return next;
        }
        return [...prev, { productId, variantId, quantity: Math.max(1, quantity) }];
      });

      if (blocked) {
        const msg = `Maximum available quantity (${variant.stockQty}) reached for ${product.name} (${variant.colorName}).`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }

      showToast(`Added ${product.name} (${variant.colorName}) to cart.`);
      return { ok: true };
    },
    [findProductAndVariant, showToast],
  );

  const updateCartQty = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const { product, variant } = findProductAndVariant(productId, variantId);
      if (quantity <= 0) {
        setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
        return;
      }
      if (variant && quantity > variant.stockQty) {
        showToast(
          `Only ${variant.stockQty} available for ${product?.name ?? 'this item'} (${variant.colorName}).`,
          'error',
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: Math.floor(quantity) }
            : i,
        ),
      );
    },
    [findProductAndVariant, showToast],
  );

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast],
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const mergeAfterLogin = useCallback(async (loggedUser: PublicUser) => {
    const guestItems = readGuestArray<CartItemInput>(GUEST_CART_KEY);
    if (guestItems.length > 0) {
      const merged = await apiFetch<{ items: CartItemInput[] }>('/api/customer/cart/merge', {
        method: 'POST',
        authMode: 'customer',
        body: JSON.stringify({ guestItems }),
      });
      setCart(merged.items);
      writeGuestArray(GUEST_CART_KEY, []);
    } else {
      const remote = await apiFetch<{ items: CartItemInput[] }>('/api/customer/cart', {
        authMode: 'customer',
      });
      setCart(remote.items);
    }

    const guestWish = readGuestArray<string>(GUEST_WISHLIST_KEY);
    const mergedWish = Array.from(new Set([...(loggedUser.wishlist ?? []), ...guestWish]));
    setWishlist(mergedWish);
    writeGuestArray(GUEST_WISHLIST_KEY, []);
  }, []);

  const loginCustomer = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCustomerToken(res.token);
      setCustomer(res.user);
      await mergeAfterLogin(res.user);
      return res.user;
    },
    [mergeAfterLogin],
  );

  const registerCustomer = useCallback(
    async (data: { fullName: string; email: string; phone: string; password: string }) => {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setCustomerToken(res.token);
      setCustomer(res.user);
      await mergeAfterLogin(res.user);
      return res.user;
    },
    [mergeAfterLogin],
  );

  const logoutCustomer = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST', authMode: 'customer' }).catch(() => {});
    setCustomerToken(null);
    setCustomer(null);
    setCart([]);
    setWishlist([]);
  }, []);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: PublicUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAdminToken(res.token);
    setAdmin(res.user);
    return res.user;
  }, []);

  const setupAdmin = useCallback(
    async (data: { fullName: string; email: string; password: string }) => {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setAdminToken(res.token);
      setAdmin(res.user);
      await refreshStorefront();
      return res.user;
    },
    [refreshStorefront],
  );

  const logoutAdmin = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST', authMode: 'admin' }).catch(() => {});
    setAdminToken(null);
    setAdmin(null);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotalPkr = useMemo(() => {
    if (!storefront) return 0;
    let paisa = 0;
    for (const item of cart) {
      const { product, variant } = findProductAndVariant(item.productId, item.variantId);
      if (!product || !variant) continue;
      const unit =
        typeof variant.priceOverridePkr === 'number' && variant.priceOverridePkr > 0
          ? variant.priceOverridePkr
          : product.pricePkr;
      paisa += Math.round(unit * 100) * item.quantity;
    }
    return Math.round(paisa) / 100;
  }, [cart, findProductAndVariant, storefront]);

  const value: StoreContextValue = {
    storefront,
    loading,
    loadError,
    refreshStorefront,
    cart,
    cartCount,
    cartSubtotalPkr,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    toggleWishlist,
    isWishlisted,
    customer,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    setCustomerProfile: setCustomer,
    admin,
    loginAdmin,
    setupAdmin,
    logoutAdmin,
    quickViewProduct,
    openQuickView: setQuickViewProduct,
    closeQuickView: () => setQuickViewProduct(null),
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
