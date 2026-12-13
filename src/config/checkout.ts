// Replace these checkout URLs with your live store links once created.
// Keep them empty string ("") to show the "Configure store URL" notice cleanly
// instead of broken links.

export const CHECKOUT_CONFIG = {
  usdPriceLabel: '$9 one-time',
  idrPriceLabel: 'Rp 79.000 sekali bayar',
  // Example: 'https://yourstore.lemonsqueezy.com/checkout/buy/...' or Gumroad URL
  globalUsdUrl: '',
  // Example: 'https://lynk.id/yourhandle/notacraft-pro' or Mayar.id checkout URL
  indonesiaIdrUrl: '',
  supportEmail: 'hello@notacraft.local',
};

/**
 * Deterministic offline license key validation so the app stays 100% client-side ($0 server).
 * Format: NC-PRO-XXXX-CCCC where XXXX is 4 alphanumeric chars and CCCC is a 4-char checksum.
 * Buyers receive a key in their Gumroad / Lemon Squeezy / Lynk.id receipt email.
 */
export function computeKeyChecksum(seed: string): string {
  const clean = seed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  let hash = 5381;
  const salt = 'NOTACRAFT-PRO-2026';
  const combined = `${clean}:${salt}`;
  for (let i = 0; i < combined.length; i += 1) {
    hash = ((hash << 5) + hash + combined.charCodeAt(i)) >>> 0;
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  let value = hash;
  for (let i = 0; i < 4; i += 1) {
    out += alphabet[value % alphabet.length];
    value = Math.floor(value / alphabet.length);
  }
  return out;
}

export function verifyProLicenseKey(rawKey: string): boolean {
  const normalized = rawKey.trim().toUpperCase();
  const match = /^NC-PRO-([A-Z0-9]{4})-([A-Z2-9]{4})$/.exec(normalized);
  if (!match) return false;
  const [, seed, providedChecksum] = match;
  return computeKeyChecksum(seed) === providedChecksum;
}
