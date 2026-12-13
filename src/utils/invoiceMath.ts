import type {
  CurrencyCode,
  CurrencyMeta,
  InvoiceDocument,
  InvoiceTotals,
  LineItem,
} from '../types/invoice';

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', label: 'USD ($) US Dollar', locale: 'en-US', decimals: 2 },
  IDR: { code: 'IDR', label: 'IDR (Rp) Rupiah', locale: 'id-ID', decimals: 0 },
  EUR: { code: 'EUR', label: 'EUR (€) Euro', locale: 'de-DE', decimals: 2 },
  GBP: { code: 'GBP', label: 'GBP (£) British Pound', locale: 'en-GB', decimals: 2 },
  SGD: { code: 'SGD', label: 'SGD (S$) Singapore Dollar', locale: 'en-SG', decimals: 2 },
};

export interface TaxPreset {
  id: string;
  name: string;
  label: string;
  rate: number;
  withholdingLabel: string;
  withholdingRate: number;
}

export const TAX_PRESETS: TaxPreset[] = [
  { id: 'none', name: 'No tax (0%)', label: 'Tax', rate: 0, withholdingLabel: '', withholdingRate: 0 },
  { id: 'ppn11', name: 'Indonesia PPN 11%', label: 'PPN (11%)', rate: 11, withholdingLabel: '', withholdingRate: 0 },
  { id: 'ppn12', name: 'Indonesia PPN 12%', label: 'PPN (12%)', rate: 12, withholdingLabel: '', withholdingRate: 0 },
  {
    id: 'ppn11_pph23',
    name: 'Indonesia PPN 11% + PPh 23 (-2%)',
    label: 'PPN (11%)',
    rate: 11,
    withholdingLabel: 'PPh 23 (-2%)',
    withholdingRate: 2,
  },
  { id: 'vat20', name: 'UK / EU VAT 20%', label: 'VAT (20%)', rate: 20, withholdingLabel: '', withholdingRate: 0 },
  { id: 'gst9', name: 'Singapore GST 9%', label: 'GST (9%)', rate: 9, withholdingLabel: '', withholdingRate: 0 },
];

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency];
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }).format(safe);
  } catch {
    return `${meta.code} ${safe.toFixed(meta.decimals)}`;
  }
}

export function computeTotals(doc: InvoiceDocument): InvoiceTotals {
  const subtotal = doc.items.reduce((sum, item) => {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const price = Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0;
    return sum + qty * price;
  }, 0);

  const rawDiscount = Number.isFinite(doc.discountValue) && doc.discountValue > 0 ? doc.discountValue : 0;
  const discountAmount =
    doc.discountMode === 'percent'
      ? Math.min(subtotal, subtotal * (Math.min(rawDiscount, 100) / 100))
      : Math.min(subtotal, rawDiscount);

  const taxableAmount = Math.max(0, subtotal - discountAmount);

  const taxRate = Number.isFinite(doc.tax.rate) && doc.tax.rate > 0 ? doc.tax.rate : 0;
  const taxAmount = taxableAmount * (taxRate / 100);

  const withholdingRate =
    Number.isFinite(doc.tax.withholdingRate) && doc.tax.withholdingRate > 0 ? doc.tax.withholdingRate : 0;
  const withholdingAmount = taxableAmount * (withholdingRate / 100);

  const total = Math.max(0, taxableAmount + taxAmount - withholdingAmount);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    withholdingAmount,
    total,
  };
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyLineItem(): LineItem {
  return {
    id: generateId('item'),
    description: '',
    details: '',
    quantity: 1,
    unitPrice: 0,
  };
}

export function createDefaultInvoice(currency: CurrencyCode = 'USD'): InvoiceDocument {
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 14);
  const year = today.getFullYear();
  const seq = String(Math.floor(100 + Math.random() * 899));

  const isIdr = currency === 'IDR';

  return {
    id: generateId('inv'),
    kind: 'invoice',
    status: 'unpaid',
    paperStyle: 'classic',
    invoiceNumber: `INV-${year}-${seq}`,
    issueDate: formatDateInput(today),
    dueDate: formatDateInput(due),
    currency,
    senderName: '',
    senderEmail: '',
    senderAddress: '',
    senderTaxId: '',
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    items: [
      {
        id: generateId('item'),
        description: isIdr ? 'Pengembangan Frontend & Integrasi UI' : 'Frontend Development & UI Implementation',
        details: isIdr ? 'React + TypeScript, responsif desktop dan mobile' : 'React + TypeScript, responsive desktop and mobile pass',
        quantity: 1,
        unitPrice: isIdr ? 2500000 : 250,
      },
    ],
    discountMode: 'percent',
    discountValue: 0,
    tax: isIdr
      ? { label: 'PPN (11%)', rate: 11, withholdingLabel: '', withholdingRate: 0 }
      : { label: 'Tax', rate: 0, withholdingLabel: '', withholdingRate: 0 },
    notes: isIdr
      ? 'Terima kasih atas kerja samanya. Mohon sertakan nomor invoice pada berita transfer.'
      : 'Thank you for your business. Please include the invoice number in your payment reference.',
    paymentInstructions: isIdr
      ? 'Transfer Bank BCA / Mandiri / Jago\nNo. Rekening: [Isi Nomor Rekening]\nAtas Nama: [Isi Nama Pemilik]'
      : 'Bank Transfer / Wise / Local Wire\nAccount Holder: [Your Name]\nAccount Details: [IBAN / Routing / Account Number]',
    updatedAt: new Date().toISOString(),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvLedger(invoices: InvoiceDocument[]): string {
  const headers = [
    'Document Type',
    'Invoice Number',
    'Status',
    'Issue Date',
    'Due Date',
    'Client Name',
    'Client Email',
    'Currency',
    'Subtotal',
    'Discount',
    'Tax',
    'Withholding',
    'Total',
  ];

  const rows = invoices.map((doc) => {
    const totals = computeTotals(doc);
    return [
      doc.kind,
      doc.invoiceNumber,
      doc.status,
      doc.issueDate,
      doc.dueDate,
      doc.clientName,
      doc.clientEmail,
      doc.currency,
      totals.subtotal.toFixed(2),
      totals.discountAmount.toFixed(2),
      totals.taxAmount.toFixed(2),
      totals.withholdingAmount.toFixed(2),
      totals.total.toFixed(2),
    ].map(escapeCsvCell);
  });

  // Prefix UTF-8 BOM so Microsoft Excel opens IDR/EUR symbols cleanly
  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
}

export function validateImportedBackup(raw: unknown): InvoiceDocument[] | null {
  if (!Array.isArray(raw)) return null;
  const valid: InvoiceDocument[] = [];
  for (const entry of raw) {
    if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as InvoiceDocument).id === 'string' &&
      typeof (entry as InvoiceDocument).invoiceNumber === 'string' &&
      Array.isArray((entry as InvoiceDocument).items)
    ) {
      valid.push(entry as InvoiceDocument);
    }
  }
  return valid.length > 0 ? valid : null;
}
