export type CurrencyCode = 'USD' | 'IDR' | 'EUR' | 'GBP' | 'SGD';

export type DocumentKind = 'invoice' | 'receipt' | 'quotation';

export type PaymentStatus = 'unpaid' | 'paid' | 'draft';

export type PaperStyle = 'classic' | 'swiss' | 'executive';

export type DiscountMode = 'percent' | 'fixed';

export interface LineItem {
  id: string;
  description: string;
  details: string;
  quantity: number;
  unitPrice: number;
}

export interface TaxConfig {
  label: string;
  rate: number; // percentage, e.g. 11 for PPN 11%, 0 for none
  withholdingLabel: string;
  withholdingRate: number; // e.g. 2 for PPh 23 (-2%)
}

export interface SenderProfile {
  id: string;
  profileName: string;
  name: string;
  email: string;
  address: string;
  taxId: string;
  paymentInstructions: string;
}

export interface InvoiceDocument {
  id: string;
  kind: DocumentKind;
  status: PaymentStatus;
  paperStyle: PaperStyle;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  senderName: string;
  senderEmail: string;
  senderAddress: string;
  senderTaxId: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  items: LineItem[];
  discountMode: DiscountMode;
  discountValue: number;
  tax: TaxConfig;
  notes: string;
  paymentInstructions: string;
  updatedAt: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  withholdingAmount: number;
  total: number;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  label: string;
  locale: string;
  decimals: number;
}
