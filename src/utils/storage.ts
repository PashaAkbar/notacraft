import type { InvoiceDocument, SenderProfile } from '../types/invoice';

const KEYS = {
  ACTIVE_DRAFT: 'notacraft_active_draft_v1',
  SAVED_INVOICES: 'notacraft_saved_invoices_v1',
  SENDER_PROFILES: 'notacraft_sender_profiles_v1',
  PRO_KEY: 'notacraft_pro_license_v1',
  THEME: 'notacraft_theme_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveDraft(): InvoiceDocument | null {
  return safeRead<InvoiceDocument | null>(KEYS.ACTIVE_DRAFT, null);
}

export function saveActiveDraft(doc: InvoiceDocument): boolean {
  return safeWrite(KEYS.ACTIVE_DRAFT, doc);
}

export function loadSavedInvoices(): InvoiceDocument[] {
  return safeRead<InvoiceDocument[]>(KEYS.SAVED_INVOICES, []);
}

export function saveSavedInvoices(docs: InvoiceDocument[]): boolean {
  return safeWrite(KEYS.SAVED_INVOICES, docs);
}

export function loadSenderProfiles(): SenderProfile[] {
  return safeRead<SenderProfile[]>(KEYS.SENDER_PROFILES, []);
}

export function saveSenderProfiles(profiles: SenderProfile[]): boolean {
  return safeWrite(KEYS.SENDER_PROFILES, profiles);
}

export function loadStoredProKey(): string {
  return safeRead<string>(KEYS.PRO_KEY, '');
}

export function saveStoredProKey(key: string): boolean {
  return safeWrite(KEYS.PRO_KEY, key);
}

export function loadTheme(): 'light' | 'dark' {
  const stored = safeRead<string>(KEYS.THEME, '');
  if (stored === 'dark' || stored === 'light') return stored;
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): boolean {
  return safeWrite(KEYS.THEME, theme);
}
