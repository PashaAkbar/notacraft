import { useEffect, useState } from 'react';
import { EditorPanel } from './components/EditorPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ArchiveIcon, KeyIcon, MoonIcon, PlusIcon, PrintIcon, SunIcon } from './components/Icons';
import { InvoicePreview } from './components/InvoicePreview';
import { LegalModal } from './components/LegalModal';
import { ProModal } from './components/ProModal';
import { verifyProLicenseKey } from './config/checkout';
import type { InvoiceDocument, SenderProfile } from './types/invoice';
import { computeTotals, createDefaultInvoice, formatMoney, generateId } from './utils/invoiceMath';
import {
  loadActiveDraft,
  loadSavedInvoices,
  loadSenderProfiles,
  loadStoredProKey,
  loadTheme,
  saveActiveDraft,
  saveSavedInvoices,
  saveSenderProfiles,
  saveStoredProKey,
  saveTheme,
} from './utils/storage';

type MobileTab = 'edit' | 'preview';

export function App() {
  const [doc, setDoc] = useState<InvoiceDocument>(() => loadActiveDraft() ?? createDefaultInvoice('USD'));
  const [savedInvoices, setSavedInvoices] = useState<InvoiceDocument[]>(() => loadSavedInvoices());
  const [profiles, setProfiles] = useState<SenderProfile[]>(() => loadSenderProfiles());
  const [proKey, setProKey] = useState<string>(() => loadStoredProKey());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'info' | 'warn'; text: string } | null>(null);

  const isPro = verifyProLicenseKey(proKey);
  const totals = computeTotals(doc);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const ok = saveActiveDraft(doc);
    if (!ok) {
      setNotice({
        kind: 'warn',
        text: 'Browser storage is full or restricted. Export a JSON backup so your work is not lost.',
      });
    }
  }, [doc]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHistoryOpen(false);
        setProOpen(false);
        setLegalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleSaveDraft = () => {
    const stamped: InvoiceDocument = { ...doc, updatedAt: new Date().toISOString() };
    const exists = savedInvoices.some((item) => item.id === stamped.id);
    const next = exists
      ? savedInvoices.map((item) => (item.id === stamped.id ? stamped : item))
      : [stamped, ...savedInvoices];
    setSavedInvoices(next);
    saveSavedInvoices(next);
    setNotice({ kind: 'info', text: `Saved ${stamped.invoiceNumber || 'draft'} to local archive.` });
  };

  const handleNewDocument = () => {
    const fresh = createDefaultInvoice(doc.currency);
    // Carry over sender info so repeat billing is fast
    fresh.senderName = doc.senderName;
    fresh.senderEmail = doc.senderEmail;
    fresh.senderAddress = doc.senderAddress;
    fresh.senderTaxId = doc.senderTaxId;
    fresh.paymentInstructions = doc.paymentInstructions;
    setDoc(fresh);
    setMobileTab('edit');
    setNotice({ kind: 'info', text: `Started new document (${fresh.invoiceNumber}).` });
  };

  const handleDuplicateSaved = (source: InvoiceDocument) => {
    const clone: InvoiceDocument = {
      ...source,
      id: generateId('inv'),
      invoiceNumber: `${source.invoiceNumber}-COPY`,
      status: 'draft',
      updatedAt: new Date().toISOString(),
    };
    const next = [clone, ...savedInvoices];
    setSavedInvoices(next);
    saveSavedInvoices(next);
    setDoc(clone);
    setHistoryOpen(false);
    setNotice({ kind: 'info', text: `Duplicated as ${clone.invoiceNumber}.` });
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedInvoices.filter((item) => item.id !== id);
    setSavedInvoices(next);
    saveSavedInvoices(next);
    setNotice({ kind: 'info', text: 'Deleted saved invoice from local archive.' });
  };

  const handleImportBackup = (imported: InvoiceDocument[]) => {
    const byId = new Map<string, InvoiceDocument>();
    for (const existing of savedInvoices) byId.set(existing.id, existing);
    for (const incoming of imported) byId.set(incoming.id, incoming);
    const merged = Array.from(byId.values()).sort((a, b) =>
      (b.updatedAt || '').localeCompare(a.updatedAt || ''),
    );
    setSavedInvoices(merged);
    saveSavedInvoices(merged);
  };

  const handleQuickFill = (patch: Partial<InvoiceDocument>, summaryText: string) => {
    setDoc((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
    setNotice({ kind: 'info', text: summaryText });
  };

  const handleSaveProfile = () => {
    const name = doc.senderName.trim();
    if (!name) {
      setNotice({ kind: 'warn', text: 'Fill in "Your name or studio" before saving a sender profile.' });
      return;
    }
    const profile: SenderProfile = {
      id: generateId('prof'),
      profileName: name,
      name,
      email: doc.senderEmail,
      address: doc.senderAddress,
      taxId: doc.senderTaxId,
      paymentInstructions: doc.paymentInstructions,
    };
    const next = [profile, ...profiles.filter((p) => p.profileName !== name)];
    setProfiles(next);
    saveSenderProfiles(next);
    setNotice({ kind: 'info', text: `Saved sender profile "${name}".` });
  };

  const handleApplyProfile = (profile: SenderProfile) => {
    setDoc((prev) => ({
      ...prev,
      senderName: profile.name,
      senderEmail: profile.email,
      senderAddress: profile.address,
      senderTaxId: profile.taxId,
      paymentInstructions: profile.paymentInstructions,
      updatedAt: new Date().toISOString(),
    }));
    setNotice({ kind: 'info', text: `Loaded sender profile "${profile.profileName}".` });
  };

  const handleDeleteProfile = (id: string) => {
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    saveSenderProfiles(next);
  };

  const handlePrintPdf = () => {
    if (doc.items.length === 0) {
      setNotice({ kind: 'warn', text: 'Add at least one line item before exporting a PDF.' });
      return;
    }
    const prevTitle = document.title;
    const safeName = (doc.invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
    document.title = safeName;
    window.print();
    window.setTimeout(() => {
      document.title = prevTitle;
    }, 300);
  };

  const handleActivatePro = (key: string) => {
    setProKey(key);
    saveStoredProKey(key);
  };

  const handleDeactivatePro = () => {
    setProKey('');
    saveStoredProKey('');
    setDoc((prev) => ({ ...prev, paperStyle: 'classic' }));
  };

  return (
    <div className="app-shell">
      <a href="#main-workbench" className="skip-link">
        Skip to invoice workbench
      </a>

      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-lockup">
            <span className="brand-mark" aria-hidden="true">N</span>
            <div>
              <h1 className="brand-title">NotaCraft</h1>
              <p className="brand-sub">Local-first invoice &amp; tax studio</p>
            </div>
          </div>
        </div>

        <nav className="topbar-actions" aria-label="Primary document actions">
          <button type="button" className="btn btn-subtle" onClick={handleNewDocument}>
            <PlusIcon size={15} />
            <span>New</span>
          </button>

          <button type="button" className="btn btn-subtle" onClick={handleSaveDraft}>
            <span>Save draft</span>
          </button>

          <button
            type="button"
            className="btn btn-subtle"
            onClick={() => setHistoryOpen(true)}
          >
            <ArchiveIcon size={15} />
            <span>Archive ({savedInvoices.length})</span>
          </button>

          <button
            type="button"
            className={`btn ${isPro ? 'btn-pro-active' : 'btn-subtle'}`}
            onClick={() => setProOpen(true)}
          >
            <KeyIcon size={15} />
            <span>{isPro ? 'Pro active' : 'Pro'}</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={handlePrintPdf}>
            <PrintIcon size={15} />
            <span>Save PDF</span>
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
        </nav>
      </header>

      {notice && (
        <div
          className={`toast-bar ${notice.kind === 'warn' ? 'is-warn' : 'is-info'}`}
          role={notice.kind === 'warn' ? 'alert' : 'status'}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            className="toast-dismiss"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="responsive-tab-bar" role="tablist" aria-label="Workspace view">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'edit'}
          className={`tab-btn ${mobileTab === 'edit' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('edit')}
        >
          Edit invoice
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'preview'}
          className={`tab-btn ${mobileTab === 'preview' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('preview')}
        >
          Live preview ({formatMoney(totals.total, doc.currency)})
        </button>
      </div>

      <main id="main-workbench" className="workbench">
        <section
          className={`pane-editor ${mobileTab === 'edit' ? 'is-visible' : 'is-hidden-compact'}`}
          aria-label="Invoice form editor"
        >
          <EditorPanel
            doc={doc}
            isPro={isPro}
            profiles={profiles}
            onChange={setDoc}
            onQuickFill={handleQuickFill}
            onSaveProfile={handleSaveProfile}
            onApplyProfile={handleApplyProfile}
            onDeleteProfile={handleDeleteProfile}
            onOpenPro={() => setProOpen(true)}
          />
        </section>

        <section
          className={`pane-preview ${mobileTab === 'preview' ? 'is-visible' : 'is-hidden-compact'}`}
          aria-label="Live printable A4 preview"
        >
          <div className="preview-sticky-wrap">
            <div className="preview-toolbar">
              <span className="preview-caption">A4 Print Preview (100% browser local)</span>
              <span className="preview-total-pill paper-mono">
                {formatMoney(totals.total, doc.currency)}
              </span>
            </div>
            <InvoicePreview doc={doc} isPro={isPro} />
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <p>NotaCraft runs locally in your browser. Zero tracking, zero server storage.</p>
        <div className="footer-links">
          <button type="button" className="link-btn" onClick={() => setProOpen(true)}>
            {isPro ? 'Manage Pro license' : 'Compare Free & Pro'}
          </button>
          <button type="button" className="link-btn" onClick={() => setLegalOpen(true)}>
            Privacy &amp; Terms
          </button>
        </div>
      </footer>

      <div className="mobile-bottom-bar" aria-label="Quick mobile actions">
        <button
          type="button"
          className="btn btn-subtle"
          onClick={() => setMobileTab((prev) => (prev === 'edit' ? 'preview' : 'edit'))}
        >
          {mobileTab === 'edit' ? 'Preview' : 'Edit'}
        </button>
        <button type="button" className="btn btn-subtle" onClick={handleSaveDraft}>
          Save
        </button>
        <button type="button" className="btn btn-primary" onClick={handlePrintPdf}>
          <PrintIcon size={15} />
          <span>Save PDF</span>
        </button>
      </div>

      <HistoryDrawer
        isOpen={historyOpen}
        invoices={savedInvoices}
        activeId={doc.id}
        isPro={isPro}
        onClose={() => setHistoryOpen(false)}
        onSelect={(loaded) => {
          setDoc(loaded);
          setNotice({ kind: 'info', text: `Loaded ${loaded.invoiceNumber}.` });
        }}
        onDuplicate={handleDuplicateSaved}
        onDelete={handleDeleteSaved}
        onImport={handleImportBackup}
        onOpenPro={() => {
          setHistoryOpen(false);
          setProOpen(true);
        }}
      />

      <ProModal
        isOpen={proOpen}
        isPro={isPro}
        activeKey={proKey}
        onClose={() => setProOpen(false)}
        onActivate={handleActivatePro}
        onDeactivate={handleDeactivatePro}
      />

      <LegalModal isOpen={legalOpen} onClose={() => setLegalOpen(false)} />
    </div>
  );
}
export default App;
