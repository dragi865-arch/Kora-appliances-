import type { Product, ProductColorVariant } from '../types';

export function formatPkr(amount: number, symbol = 'Rs'): string {
  const num = Number(amount);
  if (Number.isNaN(num)) return `${symbol} 0`;
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `${symbol} ${num.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function getVariantStockLabel(variant: ProductColorVariant | undefined): {
  label: string;
  available: boolean;
  verified: boolean;
} {
  if (!variant || variant.stockQty <= 0) {
    return { label: 'Out of Stock', available: false, verified: true };
  }
  if (!variant.stockVerified) {
    return { label: 'Pending Stock Verification', available: true, verified: false };
  }
  if (variant.stockQty <= 2) {
    return { label: `Low Stock (${variant.stockQty} left)`, available: true, verified: true };
  }
  return { label: 'In Stock', available: true, verified: true };
}

export function getProductStockSummary(product: Product): {
  label: string;
  available: boolean;
  verified: boolean;
  totalQty: number;
} {
  const totalQty = product.variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0);
  if (totalQty <= 0) {
    return { label: 'Out of Stock', available: false, verified: true, totalQty: 0 };
  }
  const anyVerified = product.variants.some((v) => v.stockVerified && v.stockQty > 0);
  if (!anyVerified) {
    return { label: 'Available · Verify at Checkout', available: true, verified: false, totalQty };
  }
  if (totalQty <= 2) {
    return { label: `Low Stock (${totalQty})`, available: true, verified: true, totalQty };
  }
  return { label: 'In Stock', available: true, verified: true, totalQty };
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function safeHref(url: string): string {
  if (!url) return '/';
  if (url.startsWith('/')) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? url : '/';
  } catch {
    return '/';
  }
}
