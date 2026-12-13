import { useRef, useState } from 'react';
import type { InvoiceDocument } from '../types/invoice';
import {
  buildCsvLedger,
  computeTotals,
  formatMoney,
  validateImportedBackup,
} from '../utils/invoiceMath';
import { CloseIcon, CopyIcon, DownloadIcon, TrashIcon } from './Icons';

interface HistoryDrawerProps {
  isOpen: boolean;
  invoices: InvoiceDocument[];
  activeId: string;
  isPro: boolean;
  onClose: () => void;
  onSelect: (doc: InvoiceDocument) => void;
  onDuplicate: (doc: InvoiceDocument) => void;
  onDelete: (id: string) => void;
  onImport: (docs: InvoiceDocument[]) => void;
  onOpenPro: () => void;
}

export function HistoryDrawer({
  isOpen,
  invoices,
  activeId,
  isPro,
  onClose,
  onSelect,
  onDuplicate,
  onDelete,
  onImport,
  onOpenPro,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'info' | 'error'; text: string } | null>(
    null,
  );
  const [isExporting, setIsExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = invoices.filter((inv) => {
    if (!normalizedQuery) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(normalizedQuery) ||
      inv.clientName.toLowerCase().includes(normalizedQuery) ||
      inv.currency.toLowerCase().includes(normalizedQuery)
    );
  });

  const triggerDownload = (content: string, filename: string, mime: string) => {
    setIsExporting(true);
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage({ kind: 'info', text: `Downloaded ${filename}.` });
    } catch {
      setStatusMessage({ kind: 'error', text: 'Could not generate download file in this browser.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleJsonBackup = () => {
    if (invoices.length === 0) {
      setStatusMessage({ kind: 'error', text: 'Save at least one invoice before exporting a backup.' });
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(
      JSON.stringify(invoices, null, 2),
      `notacraft-backup-${stamp}.json`,
      'application/json;charset=utf-8',
    );
  };

  const handleCsvExport = () => {
    if (!isPro) {
      onOpenPro();
      return;
    }
    if (invoices.length === 0) {
      setStatusMessage({ kind: 'error', text: 'Save at least one invoice before exporting CSV.' });
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(
      buildCsvLedger(invoices),
      `notacraft-ledger-${stamp}.csv`,
      'text/csv;charset=utf-8',
    );
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const valid = validateImportedBackup(parsed);
      if (!valid) {
        setStatusMessage({
          kind: 'error',
          text: 'File is not a valid NotaCraft JSON backup. No records were changed.',
        });
        return;
      }
      onImport(valid);
      setStatusMessage({ kind: 'info', text: `Imported ${valid.length} saved invoice(s).` });
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'Could not read that JSON file. Check that it is valid UTF-8 JSON.',
      });
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-history-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <h2 id="drawer-history-title" className="drawer-title">Saved invoices</h2>
            <p className="drawer-sub">Stored locally in this browser only.</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close saved invoices drawer"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="drawer-tools">
          <div className="field">
            <label htmlFor="history-search">Search by number, client, or currency</label>
            <input
              id="history-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="INV-2026 or client name"
            />
          </div>

          <div className="drawer-btn-row">
            <button
              type="button"
              className="btn btn-subtle btn-sm"
              disabled={isExporting}
              onClick={handleJsonBackup}
            >
              <DownloadIcon />
              <span>{isExporting ? 'Exporting...' : 'JSON Backup'}</span>
            </button>

            <button
              type="button"
              className="btn btn-subtle btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <span>Restore JSON</span>
            </button>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isExporting}
              onClick={handleCsvExport}
            >
              <DownloadIcon />
              <span>{isPro ? 'Export CSV Ledger' : 'CSV Ledger (Pro)'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Import NotaCraft JSON backup file"
              onChange={handleFileImport}
            />
          </div>

          {statusMessage && (
            <p
              className={`inline-feedback ${statusMessage.kind === 'error' ? 'is-error' : 'is-info'}`}
              role={statusMessage.kind === 'error' ? 'alert' : 'status'}
            >
              {statusMessage.text}
            </p>
          )}
        </div>

        <div className="drawer-body">
          {invoices.length === 0 ? (
            <div className="empty-state" role="status">
              <p className="empty-title">No saved invoices yet</p>
              <p className="empty-desc">
                Click "Save draft" in the top bar to keep an invoice in your local archive.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state" role="status">
              <p className="empty-title">No matches for "{query}"</p>
              <p className="empty-desc">Try searching by invoice number or client name.</p>
            </div>
          ) : (
            <ul className="history-list">
              {filtered.map((inv) => {
                const totals = computeTotals(inv);
                const isCurrent = inv.id === activeId;
                return (
                  <li key={inv.id} className={`history-item ${isCurrent ? 'is-current' : ''}`}>
                    <button
                      type="button"
                      className="history-load-btn"
                      onClick={() => {
                        onSelect(inv);
                        onClose();
                      }}
                    >
                      <span className="history-row-top">
                        <span className="paper-mono">{inv.invoiceNumber || 'Untitled'}</span>
                        <span className={`history-status status-${inv.status}`}>{inv.status}</span>
                      </span>
                      <span className="history-client">
                        {inv.clientName.trim() || 'No client name'}
                      </span>
                      <span className="history-row-bot">
                        <span>{inv.issueDate}</span>
                        <span className="paper-mono">
                          {formatMoney(totals.total, inv.currency)}
                        </span>
                      </span>
                    </button>

                    <div className="history-item-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Duplicate ${inv.invoiceNumber}`}
                        onClick={() => onDuplicate(inv)}
                      >
                        <CopyIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        aria-label={`Delete ${inv.invoiceNumber}`}
                        onClick={() => onDelete(inv.id)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
