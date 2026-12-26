import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  calculateFinancials,
  checkRateLimit,
  generateOrderNumber,
  hashPassword,
  isSafeHttpUrl,
  revokeToken,
  sanitizeCsvCell,
  signToken,
  verifyPassword,
  verifyToken,
  type TokenPayload,
} from './server/security.ts';
import {
  HERO_IMAGE_URL,
  hasConfiguredAdmin,
  loadDb,
  saveDb,
  toPublicUser,
} from './server/store.ts';
import type {
  CartItemInput,
  HydratedCartItem,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  StoreDatabase,
} from './server/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function extractBearer(req: Request): string | null {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return null;
  const t = h.slice(7).trim();
  return t || null;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = extractBearer(req);
  if (token) {
    req.auth = verifyToken(token) ?? undefined;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  if (!payload.envAdmin) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Account is inactive or no longer exists.' });
      return;
    }
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0]!.trim();
  return req.socket.remoteAddress || 'unknown';
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hydrateCart(db: StoreDatabase, items: CartItemInput[]): {
  items: HydratedCartItem[];
  productSubtotalPkr: number;
  issues: string[];
} {
  const hydrated: HydratedCartItem[] = [];
  const issues: string[] = [];
  let subtotalPaisa = 0;

  for (const input of items) {
    const product = db.products.find((p) => p.id === input.productId && !p.isArchived);
    if (!product) {
      issues.push('One or more items in your cart are no longer available.');
      continue;
    }
    const variant = product.variants.find((v) => v.id === input.variantId);
    if (!variant) {
      issues.push(`Selected colour for ${product.name} is no longer available.`);
      continue;
    }
    if (variant.stockQty <= 0) {
      issues.push(`${product.name} (${variant.colorName}) is currently out of stock.`);
      continue;
    }
    const qty = Math.floor(Number(input.quantity) || 0);
    if (qty <= 0) continue;
    if (qty > variant.stockQty) {
      issues.push(
        `Only ${variant.stockQty} available for ${product.name} (${variant.colorName}). Please reduce quantity.`,
      );
    }
    const unitPrice =
      typeof variant.priceOverridePkr === 'number' && variant.priceOverridePkr > 0
        ? variant.priceOverridePkr
        : product.pricePkr;
    const effectiveQty = Math.min(qty, variant.stockQty);
    const linePaisa = Math.round(unitPrice * 100) * effectiveQty;
    subtotalPaisa += linePaisa;

    hydrated.push({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: variant.imageUrl || product.imageUrl,
      visualKey: product.visualKey,
      variantId: variant.id,
      colorName: variant.colorName,
      colorHex: variant.colorHex,
      unitPricePkr: unitPrice,
      quantity: effectiveQty,
      stockQty: variant.stockQty,
      stockVerified: variant.stockVerified,
      lineSubtotalPkr: Math.round(linePaisa) / 100,
    });
  }

  return {
    items: hydrated,
    productSubtotalPkr: Math.round(subtotalPaisa) / 100,
    issues,
  };
}

function resolveDeliveryZone(db: StoreDatabase, zoneId: string) {
  const zone = db.deliveryZones.find((z) => z.id === zoneId);
  if (!zone) return { available: false, reason: 'Selected delivery location was not found.' } as const;
  const province = db.provinces.find((p) => p.id === zone.provinceId);
  const city = db.cities.find((c) => c.id === zone.cityId);
  if (!province?.isEnabled || !city?.isEnabled || !zone.isEnabled) {
    return {
      available: false,
      reason: 'Delivery is currently disabled for the selected location.',
      zone,
      province,
      city,
    } as const;
  }
  if (zone.ratePkr === null || typeof zone.ratePkr !== 'number' || Number.isNaN(zone.ratePkr) || zone.ratePkr < 0) {
    return {
      available: false,
      requiresConfiguration: true,
      reason:
        'Delivery fee for this location has not been configured by the administrator yet. Order confirmation is disabled until a delivery rate is set.',
      zone,
      province,
      city,
    } as const;
  }
  return {
    available: true,
    zone,
    province,
    city,
    ratePkr: zone.ratePkr,
  } as const;
}

const cartItemSchema = z.object({
  productId: z.string().min(1).max(120),
  variantId: z.string().min(1).max(120),
  quantity: z.number().int().min(1).max(99),
});

const addressSchema = z.object({
  label: z.string().trim().min(1).max(60),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  provinceId: z.string().min(1).max(120),
  cityId: z.string().min(1).max(120),
  zoneId: z.string().min(1).max(120),
  completeAddress: z.string().trim().min(5).max(300),
  postalCode: z.string().trim().max(20).optional().default(''),
});

const createOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  items: z.array(cartItemSchema).min(1).max(50),
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(160),
    phone: z.string().trim().min(7).max(30),
  }),
  delivery: z.object({
    provinceId: z.string().min(1).max(120),
    cityId: z.string().min(1).max(120),
    zoneId: z.string().min(1).max(120),
    completeAddress: z.string().trim().min(5).max(350),
    postalCode: z.string().trim().max(20).optional().default(''),
  }),
  paymentMethod: z.enum(['cod', 'bank_transfer', 'online_payment', 'card']),
  referenceCode: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use('/api', attachAuth);

  // --- Public Storefront & Catalog ---
  app.get('/api/storefront', (_req, res) => {
    const db = loadDb();
    const activeCategories = db.categories
      .filter((c) => !c.isArchived)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const activeProducts = db.products.filter((p) => !p.isArchived);
    const bestSellers = activeProducts.filter((p) => p.isBestSeller);
    const featured = activeProducts.filter((p) => p.isFeatured);
    const newArrivals = [...activeProducts]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);

    res.json({
      heroImageUrl: HERO_IMAGE_URL,
      categories: activeCategories,
      products: activeProducts,
      bestSellers,
      featured,
      newArrivals,
      promotions: db.promotions,
      taxSettings: db.taxSettings,
      storeSettings: db.storeSettings,
      provinces: db.provinces.filter((p) => p.isEnabled),
      cities: db.cities.filter((c) => c.isEnabled),
      deliveryZones: db.deliveryZones.filter((z) => z.isEnabled),
      adminSetupRequired: !hasConfiguredAdmin(),
    });
  });

  app.get('/api/categories', (_req, res) => {
    const db = loadDb();
    res.json({
      categories: db.categories.filter((c) => !c.isArchived).sort((a, b) => a.sortOrder - b.sortOrder),
    });
  });

  app.get('/api/products', (req, res) => {
    const db = loadDb();
    let list = db.products.filter((p) => !p.isArchived);
    const q = String(req.query['q'] ?? '').trim().toLowerCase();
    const category = String(req.query['category'] ?? '').trim().toLowerCase();
    const color = String(req.query['color'] ?? '').trim().toLowerCase();
    const availability = String(req.query['availability'] ?? '').trim();
    const minPrice = Number(req.query['minPrice']);
    const maxPrice = Number(req.query['maxPrice']);
    const sort = String(req.query['sort'] ?? 'newest');
    const offersOnly = req.query['offers'] === 'true';

    if (category && category !== 'all') {
      list = list.filter((p) => p.categorySlug.toLowerCase() === category || p.group === category);
    }
    if (offersOnly) {
      const activePromoGroups = new Set(db.promotions.filter((pr) => pr.isActive).map((pr) => pr.group));
      list = list.filter((p) => activePromoGroups.has(p.group) || Boolean(p.promotionId));
    }
    if (q) {
      list = list.filter((p) => {
        const colorsText = p.variants.map((v) => v.colorName.toLowerCase()).join(' ');
        const priceStr = String(p.pricePkr);
        return (
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          colorsText.includes(q) ||
          priceStr.includes(q)
        );
      });
    }
    if (color && color !== 'all') {
      list = list.filter((p) =>
        p.variants.some((v) => v.colorName.toLowerCase() === color && v.stockQty > 0),
      );
    }
    if (availability === 'in_stock') {
      list = list.filter((p) => p.variants.some((v) => v.stockQty > 0));
    } else if (availability === 'out_of_stock') {
      list = list.filter((p) => p.variants.every((v) => v.stockQty <= 0));
    } else if (availability === 'verified') {
      list = list.filter((p) => p.variants.some((v) => v.stockVerified && v.stockQty > 0));
    }
    if (!Number.isNaN(minPrice) && minPrice > 0) {
      list = list.filter((p) => p.pricePkr >= minPrice);
    }
    if (!Number.isNaN(maxPrice) && maxPrice > 0) {
      list = list.filter((p) => p.pricePkr <= maxPrice);
    }

    switch (sort) {
      case 'price_asc':
        list.sort((a, b) => a.pricePkr - b.pricePkr);
        break;
      case 'price_desc':
        list.sort((a, b) => b.pricePkr - a.pricePkr);
        break;
      case 'alpha':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.json({ products: list });
  });

  app.get('/api/products/:slug', (req, res) => {
    const db = loadDb();
    const product = db.products.find((p) => p.slug === req.params.slug && !p.isArchived);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const related = db.products
      .filter((p) => !p.isArchived && p.id !== product.id && p.group === product.group)
      .slice(0, 4);
    res.json({ product, related });
  });

  // --- Delivery Location & Server Calculation ---
  app.get('/api/delivery/locations', (_req, res) => {
    const db = loadDb();
    res.json({
      provinces: db.provinces.filter((p) => p.isEnabled),
      cities: db.cities.filter((c) => c.isEnabled),
      zones: db.deliveryZones.filter((z) => z.isEnabled),
    });
  });

  app.post('/api/delivery/lookup', (req, res) => {
    const parsed = z.object({ zoneId: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid delivery zone is required.' });
      return;
    }
    const db = loadDb();
    const result = resolveDeliveryZone(db, parsed.data.zoneId);
    if (!result.available) {
      res.json({
        available: false,
        requiresConfiguration: 'requiresConfiguration' in result ? result.requiresConfiguration : false,
        reason: result.reason,
        ratePkr: null,
      });
      return;
    }
    res.json({
      available: true,
      ratePkr: result.ratePkr,
      estimatedDays: result.zone.estimatedDays,
      requiresManualApproval: result.zone.requiresManualApproval,
      specialNote: result.zone.specialNote,
      provinceName: result.province?.name ?? '',
      cityName: result.city?.name ?? '',
      areaName: result.zone.areaName,
    });
  });

  app.post('/api/checkout/calculate', (req, res) => {
    const parsed = z
      .object({
        items: z.array(cartItemSchema).max(50),
        zoneId: z.string().optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cart payload.' });
      return;
    }
    const db = loadDb();
    const cart = hydrateCart(db, parsed.data.items);
    const zoneCheck = parsed.data.zoneId ? resolveDeliveryZone(db, parsed.data.zoneId) : null;
    const deliveryFee = zoneCheck && zoneCheck.available ? zoneCheck.ratePkr : 0;
    const financials = calculateFinancials(cart.productSubtotalPkr, deliveryFee, db.taxSettings);

    res.json({
      items: cart.items,
      stockIssues: cart.issues,
      delivery: zoneCheck
        ? {
            selected: true,
            available: zoneCheck.available,
            requiresConfiguration:
              'requiresConfiguration' in zoneCheck ? Boolean(zoneCheck.requiresConfiguration) : false,
            reason: zoneCheck.available ? '' : zoneCheck.reason,
            ratePkr: zoneCheck.available ? zoneCheck.ratePkr : null,
            estimatedDays: zoneCheck.available ? zoneCheck.zone.estimatedDays : '',
            requiresManualApproval: zoneCheck.available ? zoneCheck.zone.requiresManualApproval : false,
          }
        : {
            selected: false,
            available: false,
            requiresConfiguration: false,
            reason: 'Select your Pakistani province, city, and delivery area to retrieve the delivery fee.',
            ratePkr: null,
            estimatedDays: '',
            requiresManualApproval: false,
          },
      pricing: financials,
      taxLabel: db.taxSettings.label,
      taxLegalNotice: db.taxSettings.legalNotice,
    });
  });

  // --- Newsletter ---
  app.post('/api/newsletter/subscribe', (req, res) => {
    if (!checkRateLimit(`nl:${getClientIp(req)}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    const parsed = z
      .object({
        email: z.string().trim().email('Please enter a valid email address.').max(160),
        consent: z.literal(true, {
          message: 'Please confirm your consent to receive updates.',
        }),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid subscription details.' });
      return;
    }
    const db = loadDb();
    const email = parsed.data.email.toLowerCase();
    const existing = db.newsletter.find((s) => s.email === email);
    if (existing) {
      existing.status = 'subscribed';
      existing.consentGiven = true;
      existing.unsubscribedAt = null;
      existing.subscribedAt = new Date().toISOString();
    } else {
      db.newsletter.push({
        id: crypto.randomUUID(),
        email,
        consentGiven: true,
        status: 'subscribed',
        subscribedAt: new Date().toISOString(),
        unsubscribedAt: null,
      });
    }
    saveDb(db);
    res.json({ message: 'You are subscribed to Kora Appliances updates.' });
  });

  app.post('/api/newsletter/unsubscribe', (req, res) => {
    const parsed = z.object({ email: z.string().trim().email().max(160) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const db = loadDb();
    const existing = db.newsletter.find((s) => s.email === parsed.data.email.toLowerCase());
    if (existing) {
      existing.status = 'unsubscribed';
      existing.unsubscribedAt = new Date().toISOString();
      saveDb(db);
    }
    res.json({ message: 'Your email has been unsubscribed from our mailing list.' });
  });

  // --- Customer Auth ---
  app.post('/api/auth/register', (req, res) => {
    if (!checkRateLimit(`reg:${getClientIp(req)}`, 8, 60_000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
      return;
    }
    const parsed = z
      .object({
        fullName: z.string().trim().min(2, 'Full name is required.').max(120),
        email: z.string().trim().email('Valid email is required.').max(160),
        phone: z.string().trim().min(7, 'Phone number is required.').max(30),
        password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration data.' });
      return;
    }
    const db = loadDb();
    const email = parsed.data.email.toLowerCase();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      email,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      role: 'customer' as const, // Never allow client to elevate role
      isActive: true,
      passwordHash: hashPassword(parsed.data.password),
      addresses: [],
      cart: [],
      wishlist: [],
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    saveDb(db);
    const token = signToken({ sub: user.id, role: 'customer', email: user.email });
    res.status(201).json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!checkRateLimit(`login:${getClientIp(req)}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }
    const parsed = z
      .object({
        email: z.string().trim().email().max(160),
        password: z.string().min(1).max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and password.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.email === parsed.data.email.toLowerCase());
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'This account has been disabled by the administrator.' });
      return;
    }
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearer(req);
    if (token) revokeToken(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    if (req.auth?.envAdmin) {
      res.json({
        user: {
          id: 'env-admin',
          email: req.auth.email,
          fullName: 'Store Administrator',
          phone: '',
          role: 'admin',
          isActive: true,
          addresses: [],
          wishlist: [],
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        phone: z.string().trim().min(7).max(30),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid name and phone number are required.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.fullName = parsed.data.fullName;
    user.phone = parsed.data.phone;
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z
      .object({
        currentPassword: z.string().min(1).max(128),
        newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password fields.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashPassword(parsed.data.newPassword);
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ message: 'Password updated successfully.' });
  });

  app.post('/api/auth/addresses', requireAuth, (req: AuthedRequest, res) => {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid address.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.addresses.push({ id: crypto.randomUUID(), ...parsed.data });
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  app.delete('/api/auth/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  // --- Authenticated Cart & Wishlist Sync ---
  app.get('/api/customer/cart', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    res.json({ items: user?.cart ?? [] });
  });

  app.put('/api/customer/cart', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z.object({ items: z.array(cartItemSchema).max(50) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid cart data.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.cart = parsed.data.items;
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ items: user.cart });
  });

  app.post('/api/customer/cart/merge', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z.object({ guestItems: z.array(cartItemSchema).max(50) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid guest cart.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const map = new Map<string, CartItemInput>();
    for (const item of [...user.cart, ...parsed.data.guestItems]) {
      const key = `${item.productId}::${item.variantId}`;
      const product = db.products.find((p) => p.id === item.productId && !p.isArchived);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant || variant.stockQty <= 0) continue;
      const existing = map.get(key);
      const nextQty = Math.min(variant.stockQty, (existing?.quantity ?? 0) + item.quantity);
      map.set(key, { productId: item.productId, variantId: item.variantId, quantity: nextQty });
    }
    user.cart = Array.from(map.values());
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ items: user.cart });
  });

  app.put('/api/customer/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const parsed = z.object({ productIds: z.array(z.string().min(1).max(120)).max(100) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid wishlist data.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.wishlist = Array.from(new Set(parsed.data.productIds));
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ wishlist: user.wishlist });
  });

  // --- Orders ---
  app.post('/api/orders', (req: AuthedRequest, res) => {
    if (!checkRateLimit(`order:${getClientIp(req)}`, 12, 60_000)) {
      res.status(429).json({ error: 'Too many order submissions. Please wait a moment.' });
      return;
    }
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid order information.' });
      return;
    }

    const db = loadDb();
    if (!db.storeSettings.guestCheckoutEnabled && !req.auth) {
      res.status(401).json({ error: 'Please sign in to place an order.' });
      return;
    }

    // Duplicate-order protection via idempotency key
    const dup = db.orders.find((o) => o.idempotencyKey === parsed.data.idempotencyKey);
    if (dup) {
      res.status(200).json({ order: dup, deduplicated: true });
      return;
    }

    // Re-validate payment method server-side
    const pm = db.storeSettings.paymentMethods.find((m) => m.id === parsed.data.paymentMethod);
    if (!pm || !pm.enabled) {
      res.status(400).json({ error: 'Selected payment method is not currently enabled.' });
      return;
    }
    if (pm.id === 'online_payment' || pm.id === 'card') {
      res.status(400).json({
        error: 'Online payment gateway credentials are not configured. Please choose an enabled payment method.',
      });
      return;
    }
    if (pm.id === 'bank_transfer' && !parsed.data.referenceCode.trim()) {
      res.status(400).json({ error: 'Please provide your bank transfer reference number.' });
      return;
    }

    // Re-validate delivery zone & configured rate server-side
    const zoneCheck = resolveDeliveryZone(db, parsed.data.delivery.zoneId);
    if (!zoneCheck.available || !zoneCheck.province || !zoneCheck.city) {
      res.status(400).json({
        error: zoneCheck.reason || 'Delivery is unavailable for the selected location.',
      });
      return;
    }

    // Re-validate product existence, prices, and variant stock strictly server-side
    const cartCheck = hydrateCart(db, parsed.data.items);
    if (cartCheck.issues.length > 0 || cartCheck.items.length === 0) {
      res.status(400).json({
        error: cartCheck.issues[0] ?? 'Your cart contains invalid or unavailable items.',
      });
      return;
    }

    // Deduct stock atomically inside synchronous write flow
    const orderItems: OrderItemSnapshot[] = [];
    for (const item of cartCheck.items) {
      const product = db.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant || variant.stockQty < item.quantity) {
        res.status(409).json({
          error: `Insufficient stock for ${item.productName} (${item.colorName}).`,
        });
        return;
      }
      variant.stockQty -= item.quantity;
      orderItems.push({
        productId: item.productId,
        productSlug: item.productSlug,
        productName: item.productName,
        imageUrl: item.imageUrl,
        visualKey: item.visualKey,
        variantId: item.variantId,
        colorName: item.colorName,
        colorHex: item.colorHex,
        sku: variant.sku,
        unitPricePkr: item.unitPricePkr,
        quantity: item.quantity,
        lineSubtotalPkr: item.lineSubtotalPkr,
      });
    }

    const pricing = calculateFinancials(
      cartCheck.productSubtotalPkr,
      zoneCheck.ratePkr,
      db.taxSettings,
    );

    const now = new Date().toISOString();
    const order: OrderRecord = {
      id: crypto.randomUUID(),
      orderNumber: generateOrderNumber(),
      idempotencyKey: parsed.data.idempotencyKey,
      userId: req.auth && !req.auth.envAdmin ? req.auth.sub : null,
      customer: {
        fullName: parsed.data.customer.fullName,
        email: parsed.data.customer.email.toLowerCase(),
        phone: parsed.data.customer.phone,
      },
      delivery: {
        provinceId: zoneCheck.province.id,
        provinceName: zoneCheck.province.name,
        cityId: zoneCheck.city.id,
        cityName: zoneCheck.city.name,
        zoneId: zoneCheck.zone.id,
        areaName: zoneCheck.zone.areaName,
        completeAddress: parsed.data.delivery.completeAddress,
        postalCode: parsed.data.delivery.postalCode || '',
      },
      items: orderItems,
      pricing,
      payment: {
        method: pm.id as PaymentMethod,
        methodLabel: pm.label,
        status: pm.id === 'cod' ? 'cod_due' : 'awaiting_verification',
        referenceCode: parsed.data.referenceCode || undefined,
      },
      status: 'Pending',
      statusHistory: [
        {
          status: 'Pending',
          note:
            pm.id === 'bank_transfer'
              ? 'Order received. Awaiting bank transfer verification.'
              : 'Order received and awaiting administrator confirmation.',
          at: now,
        },
      ],
      notes: parsed.data.notes,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);

    // Clear authenticated user's persisted cart after order placement
    if (order.userId) {
      const user = db.users.find((u) => u.id === order.userId);
      if (user) {
        user.cart = [];
        user.updatedAt = now;
      }
    }

    saveDb(db);
    res.status(201).json({ order });
  });

  app.get('/api/orders/mine', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const orders = db.orders.filter(
      (o) => o.userId === req.auth!.sub || o.customer.email === req.auth!.email.toLowerCase(),
    );
    res.json({ orders });
  });

  app.get('/api/orders/track/:orderNumber', (req: AuthedRequest, res) => {
    const db = loadDb();
    const order = db.orders.find(
      (o) => o.orderNumber.toUpperCase() === req.params.orderNumber.trim().toUpperCase(),
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found. Please check your order number.' });
      return;
    }
    const emailParam = String(req.query['email'] ?? '').trim().toLowerCase();
    const isAdmin = req.auth?.role === 'admin';
    const isOwner = Boolean(
      req.auth &&
        (order.userId === req.auth.sub || order.customer.email === req.auth.email.toLowerCase()),
    );
    const emailMatches = Boolean(emailParam && order.customer.email === emailParam);

    if (!isAdmin && !isOwner && !emailMatches) {
      res.status(403).json({
        error: 'Enter the email address used during checkout (or sign in to your account) to view this order.',
      });
      return;
    }
    res.json({ order });
  });

  // --- Admin Setup & Login (protected, server-side RBAC) ---
  app.get('/api/admin/setup-status', (_req, res) => {
    const envConfigured = Boolean(process.env['ADMIN_PASSWORD']?.trim());
    res.json({
      setupRequired: !hasConfiguredAdmin(),
      envManaged: envConfigured,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (!checkRateLimit(`admin-setup:${getClientIp(req)}`, 5, 60_000)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }
    if (hasConfiguredAdmin()) {
      res.status(403).json({ error: 'Administrator account is already configured.' });
      return;
    }
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(160),
        password: z.string().min(8, 'Admin password must be at least 8 characters.').max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid setup details.' });
      return;
    }
    const db = loadDb();
    const email = parsed.data.email.toLowerCase();
    const now = new Date().toISOString();
    const existing = db.users.find((u) => u.email === email);
    let adminUser;
    if (existing) {
      existing.role = 'admin';
      existing.fullName = parsed.data.fullName;
      existing.passwordHash = hashPassword(parsed.data.password);
      existing.isActive = true;
      existing.updatedAt = now;
      adminUser = existing;
    } else {
      adminUser = {
        id: crypto.randomUUID(),
        email,
        fullName: parsed.data.fullName,
        phone: '',
        role: 'admin' as const,
        isActive: true,
        passwordHash: hashPassword(parsed.data.password),
        addresses: [],
        cart: [],
        wishlist: [],
        createdAt: now,
        updatedAt: now,
      };
      db.users.push(adminUser);
    }
    saveDb(db);
    const token = signToken({ sub: adminUser.id, role: 'admin', email: adminUser.email });
    res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!checkRateLimit(`admin-login:${getClientIp(req)}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }
    const parsed = z
      .object({
        email: z.string().trim().email().max(160),
        password: z.string().min(1).max(128),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const envPass = process.env['ADMIN_PASSWORD']?.trim();
    const envEmail = (process.env['ADMIN_EMAIL']?.trim() || 'admin@koraappliances.pk').toLowerCase();

    if (envPass) {
      const a = Buffer.from(parsed.data.password);
      const b = Buffer.from(envPass);
      const passMatches = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (passMatches && email === envEmail) {
        const token = signToken({ sub: 'env-admin', role: 'admin', email: envEmail, envAdmin: true });
        res.json({
          token,
          user: {
            id: 'env-admin',
            email: envEmail,
            fullName: 'Store Administrator',
            phone: '',
            role: 'admin',
            isActive: true,
            addresses: [],
            wishlist: [],
            createdAt: new Date().toISOString(),
          },
        });
        return;
      }
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email === email && u.role === 'admin' && u.isActive);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    const token = signToken({ sub: user.id, role: 'admin', email: user.email });
    res.json({ token, user: toPublicUser(user) });
  });

  // --- Protected Admin Routes ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = loadDb();
    const validOrders = db.orders.filter((o) => o.status !== 'Cancelled');
    const revenuePaisa = validOrders.reduce(
      (sum, o) => sum + Math.round(o.pricing.totalPayablePkr * 100),
      0,
    );
    const activeProducts = db.products.filter((p) => !p.isArchived);
    const lowStockProducts = activeProducts.filter((p) =>
      p.variants.some((v) => v.stockQty <= 2),
    );
    const unverifiedProducts = activeProducts.filter((p) =>
      p.variants.some((v) => !v.stockVerified),
    );
    const unconfiguredZones = db.deliveryZones.filter(
      (z) => z.isEnabled && (z.ratePkr === null || z.ratePkr === undefined),
    );

    res.json({
      stats: {
        totalOrders: db.orders.length,
        totalRevenuePkr: Math.round(revenuePaisa) / 100,
        pendingOrders: db.orders.filter((o) => o.status === 'Pending').length,
        confirmedOrders: db.orders.filter((o) => o.status === 'Confirmed').length,
        completedOrders: db.orders.filter((o) => o.status === 'Delivered').length,
        totalProducts: activeProducts.length,
        lowStockProducts: lowStockProducts.length,
        unverifiedProducts: unverifiedProducts.length,
        unconfiguredZones: unconfiguredZones.length,
        subscriberCount: db.newsletter.filter((n) => n.status === 'subscribed').length,
        customerCount: db.users.filter((u) => u.role === 'customer').length,
      },
      recentOrders: db.orders.slice(0, 6),
    });
  });

  // Admin Products CRUD
  const variantSchema = z.object({
    id: z.string().min(1).max(120).optional(),
    colorName: z.string().trim().min(1).max(60),
    colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    sku: z.string().trim().min(1).max(60),
    stockQty: z.number().int().min(0).max(100000),
    stockVerified: z.boolean(),
    priceOverridePkr: z.number().min(0).nullable().optional(),
  });

  const productSchema = z.object({
    name: z.string().trim().min(2).max(120),
    categorySlug: z.string().trim().min(1).max(80),
    pricePkr: z.number().min(1).max(100_000_000),
    shortDescription: z.string().trim().min(4).max(260),
    description: z.string().trim().min(4).max(2000),
    imageUrl: z.string().trim().max(500).optional().default(''),
    visualKey: z.string().trim().max(60).optional().default('refrigerator'),
    specifications: z
      .array(z.object({ label: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(160) }))
      .max(30),
    variants: z.array(variantSchema).min(1).max(20),
    isFeatured: z.boolean().optional().default(false),
    isBestSeller: z.boolean().optional().default(false),
    isArchived: z.boolean().optional().default(false),
  });

  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ products: db.products, categories: db.categories });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product fields.' });
      return;
    }
    const db = loadDb();
    const cat = db.categories.find((c) => c.slug === parsed.data.categorySlug);
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }
    const imgUrl = parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl) ? parsed.data.imageUrl : '';
    const baseSlug = slugify(parsed.data.name) || 'product';
    let slug = baseSlug;
    let i = 2;
    while (db.products.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${i++}`;
    }
    const now = new Date().toISOString();
    const newProduct = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      name: parsed.data.name,
      categorySlug: cat.slug,
      categoryName: cat.name,
      group: cat.group,
      pricePkr: Math.round(parsed.data.pricePkr * 100) / 100,
      shortDescription: parsed.data.shortDescription,
      description: parsed.data.description,
      imageUrl: imgUrl,
      gallery: imgUrl ? [imgUrl] : [],
      visualKey: parsed.data.visualKey || cat.visualKey,
      specifications: parsed.data.specifications,
      variants: parsed.data.variants.map((v) => ({
        ...v,
        id: v.id || `var-${crypto.randomUUID().slice(0, 8)}`,
      })),
      isFeatured: parsed.data.isFeatured,
      isBestSeller: parsed.data.isBestSeller,
      isArchived: parsed.data.isArchived,
      createdAt: now,
      updatedAt: now,
    };
    db.products.unshift(newProduct);
    saveDb(db);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product update.' });
      return;
    }
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (parsed.data.name !== undefined) product.name = parsed.data.name;
    if (parsed.data.categorySlug !== undefined) {
      const cat = db.categories.find((c) => c.slug === parsed.data.categorySlug);
      if (cat) {
        product.categorySlug = cat.slug;
        product.categoryName = cat.name;
        product.group = cat.group;
      }
    }
    if (parsed.data.pricePkr !== undefined) product.pricePkr = Math.round(parsed.data.pricePkr * 100) / 100;
    if (parsed.data.shortDescription !== undefined) product.shortDescription = parsed.data.shortDescription;
    if (parsed.data.description !== undefined) product.description = parsed.data.description;
    if (parsed.data.imageUrl !== undefined) {
      product.imageUrl =
        parsed.data.imageUrl && isSafeHttpUrl(parsed.data.imageUrl) ? parsed.data.imageUrl : '';
      product.gallery = product.imageUrl ? [product.imageUrl] : [];
    }
    if (parsed.data.specifications !== undefined) product.specifications = parsed.data.specifications;
    if (parsed.data.variants !== undefined) {
      product.variants = parsed.data.variants.map((v) => ({
        ...v,
        id: v.id || `var-${crypto.randomUUID().slice(0, 8)}`,
      }));
    }
    if (parsed.data.isFeatured !== undefined) product.isFeatured = parsed.data.isFeatured;
    if (parsed.data.isBestSeller !== undefined) product.isBestSeller = parsed.data.isBestSeller;
    if (parsed.data.isArchived !== undefined) product.isArchived = parsed.data.isArchived;
    product.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    product.isArchived = true;
    product.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true });
  });

  // Admin Categories CRUD
  const categorySchema = z.object({
    name: z.string().trim().min(2).max(80),
    singularName: z.string().trim().min(2).max(80),
    description: z.string().trim().min(4).max(240),
    group: z.enum(['refrigeration', 'cooking', 'small']),
    visualKey: z.string().trim().max(60).optional().default('refrigerator'),
    isArchived: z.boolean().optional().default(false),
  });

  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    res.json({ categories: loadDb().categories });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid category.' });
      return;
    }
    const db = loadDb();
    const slug = slugify(parsed.data.name);
    if (db.categories.some((c) => c.slug === slug)) {
      res.status(409).json({ error: 'Category with that name already exists.' });
      return;
    }
    const cat = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      name: parsed.data.name,
      singularName: parsed.data.singularName,
      description: parsed.data.description,
      group: parsed.data.group,
      imageUrl: '',
      visualKey: parsed.data.visualKey,
      sortOrder: db.categories.length + 1,
      isArchived: parsed.data.isArchived,
    };
    db.categories.push(cat);
    saveDb(db);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category update.' });
      return;
    }
    const db = loadDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    Object.assign(cat, parsed.data);
    saveDb(db);
    res.json({ category: cat });
  });

  // Admin Orders
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const db = loadDb();
    let list = [...db.orders];
    const q = String(req.query['q'] ?? '').trim().toLowerCase();
    const status = String(req.query['status'] ?? '').trim();
    if (status && status !== 'all') list = list.filter((o) => o.status === status);
    if (q) {
      list = list.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customer.fullName.toLowerCase().includes(q) ||
          o.customer.email.toLowerCase().includes(q) ||
          o.delivery.cityName.toLowerCase().includes(q),
      );
    }
    res.json({ orders: list });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        status: z.enum(ORDER_STATUSES as [OrderStatus, ...OrderStatus[]]),
        note: z.string().trim().max(300).optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid order status is required.' });
      return;
    }
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const now = new Date().toISOString();
    order.status = parsed.data.status;
    if (parsed.data.status === 'Delivered' && order.payment.method === 'cod') {
      order.payment.status = 'paid';
    }
    order.statusHistory.push({
      status: parsed.data.status,
      note: parsed.data.note || `Order marked as ${parsed.data.status} by administrator.`,
      at: now,
    });
    order.updatedAt = now;
    saveDb(db);
    res.json({ order });
  });

  // Admin Delivery Management
  app.get('/api/admin/delivery', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({
      provinces: db.provinces,
      cities: db.cities,
      zones: db.deliveryZones,
    });
  });

  app.post('/api/admin/delivery/provinces', requireAdmin, (req, res) => {
    const parsed = z.object({ name: z.string().trim().min(2).max(80) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Province name is required.' });
      return;
    }
    const db = loadDb();
    const province = { id: `prov-${slugify(parsed.data.name)}-${crypto.randomBytes(2).toString('hex')}`, name: parsed.data.name, isEnabled: true };
    db.provinces.push(province);
    saveDb(db);
    res.status(201).json({ province });
  });

  app.post('/api/admin/delivery/cities', requireAdmin, (req, res) => {
    const parsed = z
      .object({ provinceId: z.string().min(1), name: z.string().trim().min(2).max(80) })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Province and city name are required.' });
      return;
    }
    const db = loadDb();
    const city = {
      id: `city-${slugify(parsed.data.name)}-${crypto.randomBytes(2).toString('hex')}`,
      provinceId: parsed.data.provinceId,
      name: parsed.data.name,
      isEnabled: true,
    };
    db.cities.push(city);
    saveDb(db);
    res.status(201).json({ city });
  });

  app.post('/api/admin/delivery/zones', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        provinceId: z.string().min(1),
        cityId: z.string().min(1),
        areaName: z.string().trim().min(2).max(160),
        ratePkr: z.number().min(0).max(500_000).nullable(),
        estimatedDays: z.string().trim().max(80).optional().default('3–5 business days'),
        specialNote: z.string().trim().max(260).optional().default(''),
        requiresManualApproval: z.boolean().optional().default(false),
        isEnabled: z.boolean().optional().default(true),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid delivery zone details are required.' });
      return;
    }
    const db = loadDb();
    const zone = {
      id: `zone-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      isVerified: parsed.data.ratePkr !== null,
    };
    db.deliveryZones.push(zone);
    saveDb(db);
    res.status(201).json({ zone });
  });

  app.put('/api/admin/delivery/zones/:id', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        areaName: z.string().trim().min(2).max(160).optional(),
        ratePkr: z.number().min(0).max(500_000).nullable().optional(),
        estimatedDays: z.string().trim().max(80).optional(),
        specialNote: z.string().trim().max(260).optional(),
        requiresManualApproval: z.boolean().optional(),
        isEnabled: z.boolean().optional(),
        isVerified: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid delivery zone update.' });
      return;
    }
    const db = loadDb();
    const zone = db.deliveryZones.find((z) => z.id === req.params.id);
    if (!zone) {
      res.status(404).json({ error: 'Delivery zone not found.' });
      return;
    }
    Object.assign(zone, parsed.data);
    if (parsed.data.ratePkr !== undefined) {
      zone.isVerified = parsed.data.ratePkr !== null;
    }
    saveDb(db);
    res.json({ zone });
  });

  app.delete('/api/admin/delivery/zones/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.deliveryZones = db.deliveryZones.filter((z) => z.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Admin Tax Settings
  app.get('/api/admin/tax', requireAdmin, (_req, res) => {
    res.json({ taxSettings: loadDb().taxSettings });
  });

  app.put('/api/admin/tax', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        ratePercent: z.number().min(0).max(50),
        includeDeliveryInTax: z.boolean(),
        label: z.string().trim().min(2).max(60),
        legalNotice: z.string().trim().max(500),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tax settings.' });
      return;
    }
    const db = loadDb();
    db.taxSettings = {
      ...parsed.data,
      ratePercent: Math.round(parsed.data.ratePercent * 100) / 100,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    res.json({ taxSettings: db.taxSettings });
  });

  // Admin Customers
  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const db = loadDb();
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const userOrders = db.orders.filter(
          (o) => o.userId === u.id || o.customer.email === u.email,
        );
        return {
          ...toPublicUser(u),
          orderCount: userOrders.length,
          totalSpentPkr: userOrders
            .filter((o) => o.status !== 'Cancelled')
            .reduce((sum, o) => sum + o.pricing.totalPayablePkr, 0),
        };
      });
    res.json({ customers });
  });

  app.patch('/api/admin/customers/:id/status', requireAdmin, (req, res) => {
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid account status required.' });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
    if (!user) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    user.isActive = parsed.data.isActive;
    user.updatedAt = new Date().toISOString();
    saveDb(db);
    res.json({ user: toPublicUser(user) });
  });

  // Admin Newsletter
  app.get('/api/admin/newsletter', requireAdmin, (_req, res) => {
    res.json({ subscribers: loadDb().newsletter });
  });

  app.patch('/api/admin/newsletter/:id', requireAdmin, (req, res) => {
    const parsed = z.object({ status: z.enum(['subscribed', 'unsubscribed']) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const db = loadDb();
    const sub = db.newsletter.find((n) => n.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    sub.status = parsed.data.status;
    sub.unsubscribedAt = parsed.data.status === 'unsubscribed' ? new Date().toISOString() : null;
    saveDb(db);
    res.json({ subscriber: sub });
  });

  app.get('/api/admin/newsletter/export', requireAdmin, (_req, res) => {
    const db = loadDb();
    const header = ['Email', 'Status', 'Consent Given', 'Subscribed At', 'Unsubscribed At']
      .map(sanitizeCsvCell)
      .join(',');
    const rows = db.newsletter.map((s) =>
      [s.email, s.status, s.consentGiven ? 'Yes' : 'No', s.subscribedAt, s.unsubscribedAt || '']
        .map(sanitizeCsvCell)
        .join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="newsletter-subscribers.csv"');
    res.send([header, ...rows].join('\n'));
  });

  // Admin Store Settings & Promotions
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ storeSettings: db.storeSettings, promotions: db.promotions });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        businessName: z.string().trim().min(2).max(100),
        tagline: z.string().trim().max(240),
        currencyCode: z.string().trim().min(2).max(6),
        currencySymbol: z.string().trim().min(1).max(6),
        supportEmail: z.string().trim().max(160),
        supportPhone: z.string().trim().max(40),
        guestCheckoutEnabled: z.boolean(),
        paymentMethods: z
          .array(
            z.object({
              id: z.enum(['cod', 'bank_transfer', 'online_payment', 'card']),
              label: z.string().trim().min(1).max(60),
              description: z.string().trim().max(240),
              enabled: z.boolean(),
              requiresGatewayConfig: z.boolean().optional(),
              bankDetails: z
                .object({
                  bankName: z.string().trim().max(100),
                  accountTitle: z.string().trim().max(120),
                  accountNumber: z.string().trim().max(60),
                  iban: z.string().trim().max(60),
                  instructions: z.string().trim().max(300),
                })
                .optional(),
            }),
          )
          .max(4),
        policies: z.object({
          faq: z.array(z.object({ question: z.string().trim().min(2), answer: z.string().trim().min(2) })).max(30),
          deliveryPolicy: z.string().trim().min(10).max(5000),
          returnsPolicy: z.string().trim().min(10).max(5000),
          privacyPolicy: z.string().trim().min(10).max(5000),
          termsConditions: z.string().trim().min(10).max(5000),
        }),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid settings payload.' });
      return;
    }
    const db = loadDb();
    // Never allow enabling online payment or card without actual server credentials
    const hasGateway = Boolean(
      process.env['PAYMENT_GATEWAY_KEY']?.trim() && process.env['PAYMENT_GATEWAY_SECRET']?.trim(),
    );
    const sanitizedPaymentMethods = parsed.data.paymentMethods.map((pm) => {
      if ((pm.id === 'online_payment' || pm.id === 'card') && !hasGateway) {
        return { ...pm, enabled: false, requiresGatewayConfig: true };
      }
      return pm;
    });
    db.storeSettings = {
      ...db.storeSettings,
      ...parsed.data,
      paymentMethods: sanitizedPaymentMethods,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    res.json({ storeSettings: db.storeSettings });
  });

  app.put('/api/admin/promotions/:id', requireAdmin, (req, res) => {
    const parsed = z
      .object({
        title: z.string().trim().min(2).max(120),
        subtitle: z.string().trim().max(260),
        badgeText: z.string().trim().max(60),
        discountPercent: z.number().min(0).max(90).nullable(),
        isActive: z.boolean(),
        ctaLabel: z.string().trim().min(1).max(60),
        ctaHref: z.string().trim().min(1).max(200),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid promotion settings.' });
      return;
    }
    const db = loadDb();
    const promo = db.promotions.find((p) => p.id === req.params.id);
    if (!promo) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    Object.assign(promo, {
      ...parsed.data,
      ctaHref: isSafeHttpUrl(parsed.data.ctaHref) ? parsed.data.ctaHref : '/shop',
      updatedAt: new Date().toISOString(),
    });
    saveDb(db);
    res.json({ promotion: promo });
  });

  // Catch unknown /api routes with JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite middleware in dev / static dist in production
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kora Appliances server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
