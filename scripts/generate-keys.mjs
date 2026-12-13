#!/usr/bin/env node
/**
 * Generate offline NotaCraft Pro license keys (NC-PRO-XXXX-CCCC)
 * to load into Gumroad, Lemon Squeezy, Lynk.id, or Mayar.id digital fulfillment.
 *
 * Usage: node scripts/generate-keys.mjs 10
 */

const count = Math.max(1, Math.min(200, Number(process.argv[2]) || 10));
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function computeChecksum(seed) {
  const clean = seed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  let hash = 5381;
  const combined = `${clean}:NOTACRAFT-PRO-2026`;
  for (let i = 0; i < combined.length; i += 1) {
    hash = ((hash << 5) + hash + combined.charCodeAt(i)) >>> 0;
  }
  let out = '';
  let value = hash;
  for (let i = 0; i < 4; i += 1) {
    out += alphabet[value % alphabet.length];
    value = Math.floor(value / alphabet.length);
  }
  return out;
}

function randomSeed() {
  let seed = '';
  for (let i = 0; i < 4; i += 1) {
    seed += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return seed;
}

for (let i = 0; i < count; i += 1) {
  const seed = randomSeed();
  console.log(`NC-PRO-${seed}-${computeChecksum(seed)}`);
}
