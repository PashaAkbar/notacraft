import type { CurrencyCode, InvoiceDocument, LineItem, TaxConfig } from '../types/invoice';
import { generateId } from './invoiceMath';

export interface SmartParseResult {
  patch: Partial<InvoiceDocument>;
  summary: string[];
  error?: string;
}

function parseNumericAmount(raw: string, suffix = ''): number {
  const cleaned = raw.trim();
  let val = 0;

  // Handle Indonesian thousand separators like 1.500.000 or 2.500.000
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    val = Number(cleaned.replace(/\./g, '').replace(',', '.'));
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    val = Number(cleaned.replace(/,/g, ''));
  } else {
    val = Number(cleaned.replace(',', '.'));
  }

  if (!Number.isFinite(val)) return 0;

  const s = suffix.toLowerCase();
  if (s === 'jt' || s === 'juta' || s === 'm') return val * 1_000_000;
  if (s === 'rb' || s === 'ribu' || s === 'k') return val * 1_000;
  return val;
}

function detectCurrency(text: string): CurrencyCode | undefined {
  if (/\bIDR\b|\bRp\.?\s?\d|\d+\s?(rb|ribu|jt|juta)\b|\bPPN\b|\bPPh\b/i.test(text)) {
    return 'IDR';
  }
  if (/\bSGD\b|S\$\s?\d/i.test(text)) return 'SGD';
  if (/\bGBP\b|£\s?\d/i.test(text)) return 'GBP';
  if (/\bEUR\b|€\s?\d/i.test(text)) return 'EUR';
  if (/\bUSD\b|\$\s?\d/i.test(text)) return 'USD';
  return undefined;
}

function detectTax(text: string): TaxConfig | undefined {
  const hasPph23 = /\bpph\s?23\b/i.test(text);
  const ppnMatch = /\bppn\s*(\d{1,2}(?:\.\d+)?)\s*%?/i.exec(text);
  if (ppnMatch || /\bppn\b/i.test(text)) {
    const rate = ppnMatch ? Number(ppnMatch[1]) : 11;
    return {
      label: `PPN (${rate}%)`,
      rate,
      withholdingLabel: hasPph23 ? 'PPh 23 (-2%)' : '',
      withholdingRate: hasPph23 ? 2 : 0,
    };
  }
  const vatMatch = /\bvat\s*(\d{1,2}(?:\.\d+)?)\s*%?/i.exec(text);
  if (vatMatch) {
    const rate = Number(vatMatch[1]);
    return { label: `VAT (${rate}%)`, rate, withholdingLabel: '', withholdingRate: 0 };
  }
  const gstMatch = /\bgst\s*(\d{1,2}(?:\.\d+)?)\s*%?/i.exec(text);
  if (gstMatch) {
    const rate = Number(gstMatch[1]);
    return { label: `GST (${rate}%)`, rate, withholdingLabel: '', withholdingRate: 0 };
  }
  const taxMatch = /\btax\s*(\d{1,2}(?:\.\d+)?)\s*%/i.exec(text);
  if (taxMatch) {
    const rate = Number(taxMatch[1]);
    return { label: `Tax (${rate}%)`, rate, withholdingLabel: '', withholdingRate: 0 };
  }
  if (hasPph23) {
    return { label: 'Tax', rate: 0, withholdingLabel: 'PPh 23 (-2%)', withholdingRate: 2 };
  }
  return undefined;
}

function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const date = y && m && d ? new Date(y, m - 1, d) : new Date();
  date.setDate(date.getDate() + days);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function parseQuickBrief(rawText: string, currentIssueDate: string): SmartParseResult {
  const text = rawText.trim();
  if (!text) {
    return {
      patch: {},
      summary: [],
      error: 'Paste a short project summary, WhatsApp chat, or itemized quote first.',
    };
  }

  const patch: Partial<InvoiceDocument> = {};
  const summary: string[] = [];

  const currency = detectCurrency(text);
  if (currency) {
    patch.currency = currency;
    summary.push(`currency ${currency}`);
  }

  const emailMatch = /\b([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/i.exec(text);
  if (emailMatch) {
    patch.clientEmail = emailMatch[1];
    summary.push('client email');
  }

  const clientMatch = /(?:^|\n)\s*(?:client|klien|bill to|to|untuk)\s*[:=-]\s*([^\n(]+)/i.exec(text);
  if (clientMatch) {
    const cleanedClient = clientMatch[1]
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
      .replace(/[()]/g, '')
      .trim();
    if (cleanedClient) {
      patch.clientName = cleanedClient;
      summary.push(`client "${cleanedClient}"`);
    }
  }

  const tax = detectTax(text);
  if (tax) {
    patch.tax = tax;
    summary.push(tax.withholdingRate > 0 ? `${tax.label} + ${tax.withholdingLabel}` : tax.label);
  }

  const dueMatch = /\b(?:due|jatuh tempo|net)\s*(?:in\s*)?(\d{1,3})\s*(?:days?|hari)?\b/i.exec(text);
  if (dueMatch) {
    const days = Math.min(365, Math.max(1, Number(dueMatch[1])));
    patch.dueDate = addDaysIso(currentIssueDate, days);
    summary.push(`due in ${days} days`);
  }

  // Extract line items from lines containing prices
  const lines = text
    .split(/\r?\n|;/)
    .map((l) => l.replace(/^[-*\u2022\d.)\s]+/, '').trim())
    .filter(Boolean);

  const items: LineItem[] = [];
  const skipPrefix = /^(client|klien|bill to|to|untuk|email|due|jatuh tempo|net|tax|ppn|pph|vat|gst|notes|catatan)\b/i;

  for (const line of lines) {
    if (skipPrefix.test(line) && !/[$€£]|Rp\.?\s?\d|\d+\s?(rb|ribu|jt|juta|k)\b/i.test(line)) {
      continue;
    }

    // Check explicit quantity patterns: "2x Item @ $120" or "Item x 2 Rp 500rb"
    let qty = 1;
    let working = line;

    const leadingQty = /^(\d+(?:\.\d+)?)\s*[x×]\s+(.+)$/i.exec(working);
    if (leadingQty) {
      qty = Number(leadingQty[1]) || 1;
      working = leadingQty[2].trim();
    } else {
      const trailingQty = /\s*[x×]\s*(\d+(?:\.\d+)?)\s*$/i.exec(working);
      if (trailingQty) {
        qty = Number(trailingQty[1]) || 1;
        working = working.slice(0, trailingQty.index).trim();
      }
    }

    // Find price token at the end or after delimiter
    const priceRegex =
      /(?:(?:USD|IDR|EUR|GBP|SGD|Rp\.?|S\$|\$|€|£)\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(jt|juta|rb|ribu|k)?(?:\s*(?:USD|IDR|EUR|GBP|SGD))?\s*$/i;
    const priceMatch = priceRegex.exec(working);

    if (!priceMatch) continue;

    const unitPrice = parseNumericAmount(priceMatch[1], priceMatch[2] || '');
    const rawDesc = working
      .slice(0, priceMatch.index)
      .replace(/[@:=,\-–]+$/g, '')
      .replace(/\b(?:Rp\.?|IDR|USD|EUR|GBP|SGD|S\$|\$|€|£)\s*$/i, '')
      .trim();

    if (!rawDesc || unitPrice <= 0) continue;

    items.push({
      id: generateId('item'),
      description: rawDesc,
      details: '',
      quantity: qty,
      unitPrice,
    });
  }

  if (items.length > 0) {
    patch.items = items;
    summary.unshift(`${items.length} line item(s)`);
  }

  if (summary.length === 0) {
    return {
      patch: {},
      summary: [],
      error:
        'No client, tax, or priced line items were detected. Try one item per line, for example: "Landing page redesign - $250" or "Pembuatan Web UMKM Rp 1.500.000".',
    };
  }

  return { patch, summary };
}

export const SAMPLE_BRIEFS = {
  usd: `Client: Horizon Labs (billing@horizonlabs.io)
2x React component audit & responsive fixes - $125
TypeScript form validation & unit tests - $150
Due in 7 days`,
  idr: `Klien: Klinik Gigi Senyum Sehat (admin@senyumsehat.id)
Pembuatan Landing Page & Tombol Booking WA Rp 1.500.000
Setup Domain & Optimasi Kecepatan Mobile Rp 350rb
PPN 11%
Jatuh tempo 7 hari`,
};
