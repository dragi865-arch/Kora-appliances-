export type UserRole = 'customer' | 'admin';

export type CategoryGroup = 'refrigeration' | 'cooking' | 'small';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'bank_transfer' | 'online_payment' | 'card';

export interface ProductColorVariant {
  id: string;
  colorName: string;
  colorHex: string;
  sku: string;
  stockQty: number;
  stockVerified: boolean;
  priceOverridePkr?: number | null;
  imageUrl?: string | null;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  group: CategoryGroup;
  pricePkr: number;
  shortDescription: string;
  description: string;
  imageUrl: string;
  gallery: string[];
  visualKey: string;
  specifications: ProductSpec[];
  variants: ProductColorVariant[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isArchived: boolean;
  promotionId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  singularName: string;
  description: string;
  group: CategoryGroup;
  imageUrl: string;
  visualKey: string;
  sortOrder: number;
  isArchived: boolean;
}

export interface Promotion {
  id: string;
  group: CategoryGroup;
  title: string;
  subtitle: string;
  badgeText: string;
  discountPercent: number | null;
  isActive: boolean;
  ctaLabel: string;
  ctaHref: string;
  updatedAt: string;
}

export interface Province {
  id: string;
  name: string;
  isEnabled: boolean;
}

export interface City {
  id: string;
  provinceId: string;
  name: string;
  isEnabled: boolean;
}

export interface DeliveryZone {
  id: string;
  provinceId: string;
  cityId: string;
  areaName: string;
  ratePkr: number | null;
  specialNote: string;
  estimatedDays: string;
  requiresManualApproval: boolean;
  isEnabled: boolean;
  isVerified: boolean;
}

export interface TaxSettings {
  ratePercent: number;
  includeDeliveryInTax: boolean;
  label: string;
  legalNotice: string;
  updatedAt: string;
}

export interface PaymentMethodConfig {
  id: PaymentMethod;
  label: string;
  description: string;
  enabled: boolean;
  requiresGatewayConfig?: boolean;
  bankDetails?: {
    bankName: string;
    accountTitle: string;
    accountNumber: string;
    iban: string;
    instructions: string;
  };
}

export interface StorePolicies {
  faq: { question: string; answer: string }[];
  deliveryPolicy: string;
  returnsPolicy: string;
  privacyPolicy: string;
  termsConditions: string;
}

export interface StoreSettings {
  businessName: string;
  tagline: string;
  currencyCode: string;
  currencySymbol: string;
  supportEmail: string;
  supportPhone: string;
  guestCheckoutEnabled: boolean;
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
  paymentMethods: PaymentMethodConfig[];
  policies: StorePolicies;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  provinceId: string;
  cityId: string;
  zoneId: string;
  completeAddress: string;
  postalCode: string;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  passwordHash: string;
  addresses: SavedAddress[];
  cart: CartItemInput[];
  wishlist: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  addresses: SavedAddress[];
  wishlist: string[];
  createdAt: string;
}

export interface CartItemInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface HydratedCartItem {
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string;
  visualKey: string;
  variantId: string;
  colorName: string;
  colorHex: string;
  unitPricePkr: number;
  quantity: number;
  stockQty: number;
  stockVerified: boolean;
  lineSubtotalPkr: number;
}

export interface OrderItemSnapshot {
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string;
  visualKey: string;
  variantId: string;
  colorName: string;
  colorHex: string;
  sku: string;
  unitPricePkr: number;
  quantity: number;
  lineSubtotalPkr: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  userId: string | null;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    provinceId: string;
    provinceName: string;
    cityId: string;
    cityName: string;
    zoneId: string;
    areaName: string;
    completeAddress: string;
    postalCode: string;
  };
  items: OrderItemSnapshot[];
  pricing: {
    productSubtotalPkr: number;
    deliveryChargePkr: number;
    taxableSubtotalPkr: number;
    taxRatePercent: number;
    taxAmountPkr: number;
    totalPayablePkr: number;
    includeDeliveryInTax: boolean;
  };
  payment: {
    method: PaymentMethod;
    methodLabel: string;
    status: 'pending' | 'awaiting_verification' | 'paid' | 'cod_due';
    referenceCode?: string;
  };
  status: OrderStatus;
  statusHistory: { status: OrderStatus; note: string; at: string }[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  consentGiven: boolean;
  status: 'subscribed' | 'unsubscribed';
  subscribedAt: string;
  unsubscribedAt?: string | null;
}

export interface StoreDatabase {
  version: number;
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  provinces: Province[];
  cities: City[];
  deliveryZones: DeliveryZone[];
  taxSettings: TaxSettings;
  storeSettings: StoreSettings;
  users: UserRecord[];
  orders: OrderRecord[];
  newsletter: NewsletterSubscriber[];
}
