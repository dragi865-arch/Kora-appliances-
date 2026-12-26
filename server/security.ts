import crypto from 'node:crypto';
import type { TaxSettings } from './types.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env['SESSION_SECRET']?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email: string;
  envAdmin?: boolean;
  exp: number;
  jti: string;
}

const REVOKED_TOKENS = new Set<string>();

export function signToken(payload: Omit<TokenPayload, 'exp' | 'jti'>, ttlSeconds = 60 * 60 * 24): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (REVOKED_TOKENS.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function revokeToken(token: string): void {
  const payload = verifyToken(token);
  if (payload?.jti) {
    REVOKED_TOKENS.add(payload.jti);
  }
}

/**
 * Reliable integer-paisa financial arithmetic to avoid floating point errors.
 */
export function toPaisa(amountPkr: number): number {
  return Math.round((Number(amountPkr) || 0) * 100);
}

export function fromPaisa(paisa: number): number {
  return Math.round(paisa) / 100;
}

export function calculateFinancials(
  productSubtotalPkr: number,
  deliveryChargePkr: number,
  taxSettings: TaxSettings,
) {
  const subPaisa = toPaisa(Math.max(0, productSubtotalPkr));
  const delPaisa = toPaisa(Math.max(0, deliveryChargePkr));
  const taxablePaisa = taxSettings.includeDeliveryInTax ? subPaisa + delPaisa : subPaisa;
  const rateBps = Math.round(Math.max(0, Math.min(100, taxSettings.ratePercent)) * 100);
  const taxPaisa = Math.round((taxablePaisa * rateBps) / 10000);
  const totalPaisa = subPaisa + delPaisa + taxPaisa;

  return {
    productSubtotalPkr: fromPaisa(subPaisa),
    deliveryChargePkr: fromPaisa(delPaisa),
    taxableSubtotalPkr: fromPaisa(taxablePaisa),
    taxRatePercent: taxSettings.ratePercent,
    taxAmountPkr: fromPaisa(taxPaisa),
    totalPayablePkr: fromPaisa(totalPaisa),
    includeDeliveryInTax: taxSettings.includeDeliveryInTax,
  };
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

// Simple in-memory rate limiter for sensitive routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KA-${y}${m}${d}-${rand}`;
}
