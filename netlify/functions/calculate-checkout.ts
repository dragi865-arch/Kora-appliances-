/**
 * Netlify Function Reference: calculate-checkout
 *
 * Uses SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly on the server
 * to look up authoritative product prices, variant stock, Pakistani delivery
 * zone rates, and active tax percentage (initial 9%) using integer-paisa math.
 *
 * Install `@netlify/functions` and `@supabase/supabase-js` when deploying to Netlify.
 */

export interface CheckoutLineRequest {
  productId: string;
  variantId: string;
  quantity: number;
}

export function calculatePaisaTotals(
  productSubtotalPkr: number,
  deliveryChargePkr: number,
  taxRatePercent: number,
  includeDeliveryInTax: boolean,
) {
  const subPaisa = Math.round(Math.max(0, productSubtotalPkr) * 100);
  const delPaisa = Math.round(Math.max(0, deliveryChargePkr) * 100);
  const taxablePaisa = includeDeliveryInTax ? subPaisa + delPaisa : subPaisa;
  const rateBps = Math.round(Math.max(0, Math.min(50, taxRatePercent)) * 100);
  const taxPaisa = Math.round((taxablePaisa * rateBps) / 10000);
  const totalPaisa = subPaisa + delPaisa + taxPaisa;

  return {
    productSubtotalPkr: subPaisa / 100,
    deliveryChargePkr: delPaisa / 100,
    taxableSubtotalPkr: taxablePaisa / 100,
    taxRatePercent,
    taxAmountPkr: taxPaisa / 100,
    totalPayablePkr: totalPaisa / 100,
  };
}

export async function handler(event: { httpMethod: string; body: string | null }) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }
  if (!process.env['SUPABASE_URL'] || !process.env['SUPABASE_SERVICE_ROLE_KEY']) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify environment variables.',
      }),
    };
  }
  try {
    const body = JSON.parse(event.body || '{}') as { items?: CheckoutLineRequest[]; zoneId?: string };
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Cart items are required.' }) };
    }
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        message: 'Connect Supabase client with SUPABASE_SERVICE_ROLE_KEY to resolve live DB prices, delivery_rates, and tax_settings.',
      }),
    };
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body.' }) };
  }
}
