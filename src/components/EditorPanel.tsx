import type {
  CurrencyCode,
  DiscountMode,
  DocumentKind,
  InvoiceDocument,
  LineItem,
  PaperStyle,
  PaymentStatus,
  SenderProfile,
} from '../types/invoice';
import { CURRENCIES, TAX_PRESETS, createEmptyLineItem, formatMoney } from '../utils/invoiceMath';
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, PlusIcon, TrashIcon } from './Icons';
import { QuickFillCard } from './QuickFillCard';

interface EditorPanelProps {
  doc: InvoiceDocument;
  isPro: boolean;
  profiles: SenderProfile[];
  onChange: (next: InvoiceDocument) => void;
  onQuickFill: (patch: Partial<InvoiceDocument>, summaryText: string) => void;
  onSaveProfile: () => void;
  onApplyProfile: (profile: SenderProfile) => void;
  onDeleteProfile: (id: string) => void;
  onOpenPro: () => void;
}

export function EditorPanel({
  doc,
  isPro,
  profiles,
  onChange,
  onQuickFill,
  onSaveProfile,
  onApplyProfile,
  onDeleteProfile,
  onOpenPro,
}: EditorPanelProps) {
  const updateField = <K extends keyof InvoiceDocument>(key: K, value: InvoiceDocument[K]) => {
    onChange({
      ...doc,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    updateField(
      'items',
      doc.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const addItem = () => {
    updateField('items', [...doc.items, createEmptyLineItem()]);
  };

  const duplicateItem = (index: number) => {
    const source = doc.items[index];
    if (!source) return;
    const copy: LineItem = {
      ...source,
      id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...doc.items];
    next.splice(index + 1, 0, copy);
    updateField('items', next);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= doc.items.length) return;
    const next = [...doc.items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateField('items', next);
  };

  const removeItem = (id: string) => {
    updateField(
      'items',
      doc.items.filter((item) => item.id !== id),
    );
  };

  const applyTaxPreset = (presetId: string) => {
    const preset = TAX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateField('tax', {
      label: preset.label,
      rate: preset.rate,
      withholdingLabel: preset.withholdingLabel,
      withholdingRate: preset.withholdingRate,
    });
  };

  const selectPaperStyle = (style: PaperStyle) => {
    if (style !== 'classic' && !isPro) {
      onOpenPro();
      return;
    }
    updateField('paperStyle', style);
  };

  return (
    <div className="editor-stack">
      <QuickFillCard issueDate={doc.issueDate} onApplyPatch={onQuickFill} />

      <section className="card" aria-labelledby="sec-doc-meta">
        <div className="card-head">
          <h2 id="sec-doc-meta" className="card-title">Document settings</h2>
        </div>

        <div className="field-grid-3">
          <div className="field">
            <label htmlFor="doc-kind">Document type</label>
            <select
              id="doc-kind"
              value={doc.kind}
              onChange={(e) => updateField('kind', e.target.value as DocumentKind)}
            >
              <option value="invoice">Invoice</option>
              <option value="receipt">Receipt / Kwitansi</option>
              <option value="quotation">Quotation / Penawaran</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="doc-status">Status</label>
            <select
              id="doc-status"
              value={doc.status}
              onChange={(e) => updateField('status', e.target.value as PaymentStatus)}
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="doc-currency">Currency</label>
            <select
              id="doc-currency"
              value={doc.currency}
              onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-grid-3">
          <div className="field">
            <label htmlFor="doc-number">Document number</label>
            <input
              id="doc-number"
              type="text"
              value={doc.invoiceNumber}
              onChange={(e) => updateField('invoiceNumber', e.target.value)}
              placeholder="INV-2026-101"
            />
          </div>

          <div className="field">
            <label htmlFor="doc-issue-date">Issue date</label>
            <input
              id="doc-issue-date"
              type="date"
              value={doc.issueDate}
              onChange={(e) => updateField('issueDate', e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="doc-due-date">
              {doc.kind === 'quotation' ? 'Valid until' : 'Due date'}
            </label>
            <input
              id="doc-due-date"
              type="date"
              value={doc.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
            />
          </div>
        </div>

        <div className="paper-style-picker">
          <span className="field-label-inline">Paper template</span>
          <div className="segmented-row" role="group" aria-label="Paper template style">
            {(['classic', 'swiss', 'executive'] as PaperStyle[]).map((style) => {
              const locked = style !== 'classic' && !isPro;
              const active = (isPro ? doc.paperStyle : 'classic') === style;
              const label =
                style === 'classic'
                  ? 'Classic'
                  : style === 'swiss'
                    ? 'Swiss Ledger (Pro)'
                    : 'Executive Band (Pro)';
              return (
                <button
                  key={style}
                  type="button"
                  className={`seg-btn ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => selectPaperStyle(style)}
                >
                  {label}
                  {locked ? ' *' : ''}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="sec-sender">
        <div className="card-head">
          <h2 id="sec-sender" className="card-title">From (Sender)</h2>
          <button
            type="button"
            className="btn btn-subtle btn-sm"
            onClick={isPro || profiles.length === 0 ? onSaveProfile : onOpenPro}
          >
            {isPro || profiles.length === 0 ? 'Save profile' : 'Save more profiles (Pro)'}
          </button>
        </div>

        {profiles.length > 0 && (
          <div className="profile-bar" aria-label="Saved sender profiles">
            {profiles.map((prof) => (
              <div key={prof.id} className="profile-chip">
                <button
                  type="button"
                  className="profile-chip-load"
                  onClick={() => onApplyProfile(prof)}
                >
                  {prof.profileName}
                </button>
                <button
                  type="button"
                  className="profile-chip-del"
                  aria-label={`Delete sender profile ${prof.profileName}`}
                  onClick={() => onDeleteProfile(prof.id)}
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="sender-name">Your name or studio</label>
            <input
              id="sender-name"
              type="text"
              value={doc.senderName}
              onChange={(e) => updateField('senderName', e.target.value)}
              placeholder="Akbar Frontend Studio"
            />
          </div>

          <div className="field">
            <label htmlFor="sender-email">Email</label>
            <input
              id="sender-email"
              type="email"
              value={doc.senderEmail}
              onChange={(e) => updateField('senderEmail', e.target.value)}
              placeholder="billing@yourstudio.com"
            />
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="sender-address">Address</label>
            <textarea
              id="sender-address"
              rows={2}
              value={doc.senderAddress}
              onChange={(e) => updateField('senderAddress', e.target.value)}
              placeholder="Jakarta, Indonesia"
            />
          </div>

          <div className="field">
            <label htmlFor="sender-tax-id">Tax ID / NPWP (optional)</label>
            <input
              id="sender-tax-id"
              type="text"
              value={doc.senderTaxId}
              onChange={(e) => updateField('senderTaxId', e.target.value)}
              placeholder="00.000.000.0-000.000"
            />
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="sec-client">
        <div className="card-head">
          <h2 id="sec-client" className="card-title">Bill to (Client)</h2>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="client-name">Client name or company</label>
            <input
              id="client-name"
              type="text"
              value={doc.clientName}
              onChange={(e) => updateField('clientName', e.target.value)}
              placeholder="PT Contoh Nusantara / Acme Inc."
            />
          </div>

          <div className="field">
            <label htmlFor="client-email">Client email</label>
            <input
              id="client-email"
              type="email"
              value={doc.clientEmail}
              onChange={(e) => updateField('clientEmail', e.target.value)}
              placeholder="finance@client.com"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="client-address">Client address</label>
          <textarea
            id="client-address"
            rows={2}
            value={doc.clientAddress}
            onChange={(e) => updateField('clientAddress', e.target.value)}
            placeholder="Street address, city, country"
          />
        </div>
      </section>

      <section className="card" aria-labelledby="sec-items">
        <div className="card-head">
          <h2 id="sec-items" className="card-title">Line items</h2>
          <button type="button" className="btn btn-primary btn-sm" onClick={addItem}>
            <PlusIcon size={15} />
            <span>Add item</span>
          </button>
        </div>

        {doc.items.length === 0 ? (
          <div className="empty-state" role="status">
            <p className="empty-title">No line items in this document</p>
            <p className="empty-desc">Add a service, deliverable, or product row to calculate totals.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={addItem}>
              <PlusIcon size={15} />
              <span>Add first line item</span>
            </button>
          </div>
        ) : (
          <div className="items-list">
            {doc.items.map((item, idx) => {
              const rowTotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
              return (
                <div key={item.id} className="line-item-card">
                  <div className="line-item-top">
                    <span className="line-item-index">Item {idx + 1}</span>
                    <div className="line-item-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Move item ${idx + 1} up`}
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                      >
                        <ArrowUpIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Move item ${idx + 1} down`}
                        disabled={idx === doc.items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                      >
                        <ArrowDownIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Duplicate item ${idx + 1}`}
                        onClick={() => duplicateItem(idx)}
                      >
                        <CopyIcon />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        aria-label={`Remove item ${idx + 1}`}
                        onClick={() => removeItem(item.id)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor={`item-desc-${item.id}`}>Item or service title</label>
                    <input
                      id={`item-desc-${item.id}`}
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Landing page redesign"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor={`item-det-${item.id}`}>Scope details (optional)</label>
                    <input
                      id={`item-det-${item.id}`}
                      type="text"
                      value={item.details}
                      onChange={(e) => updateItem(item.id, { details: e.target.value })}
                      placeholder="Responsive desktop and mobile PR"
                    />
                  </div>

                  <div className="field-grid-item-nums">
                    <div className="field">
                      <label htmlFor={`item-qty-${item.id}`}>Qty</label>
                      <input
                        id={`item-qty-${item.id}`}
                        type="number"
                        min="0"
                        step="0.5"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, { quantity: Number(e.target.value) || 0 })
                        }
                      />
                    </div>

                    <div className="field">
                      <label htmlFor={`item-rate-${item.id}`}>Unit rate ({doc.currency})</label>
                      <input
                        id={`item-rate-${item.id}`}
                        type="number"
                        min="0"
                        step={doc.currency === 'IDR' ? '10000' : '1'}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.id, { unitPrice: Number(e.target.value) || 0 })
                        }
                      />
                    </div>

                    <div className="line-item-subtotal">
                      <span className="field-label-inline">Line total</span>
                      <span className="mono-value">{formatMoney(rowTotal, doc.currency)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="sec-tax">
        <div className="card-head">
          <h2 id="sec-tax" className="card-title">Tax, withholding, and discount</h2>
        </div>

        <div className="field">
          <label htmlFor="tax-preset">Quick tax preset (Indonesia & global)</label>
          <select
            id="tax-preset"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) applyTaxPreset(e.target.value);
            }}
          >
            <option value="">Choose a preset to fill rates...</option>
            {TAX_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="tax-label">Tax label</label>
            <input
              id="tax-label"
              type="text"
              value={doc.tax.label}
              onChange={(e) =>
                updateField('tax', { ...doc.tax, label: e.target.value })
              }
              placeholder="PPN (11%) / VAT"
            />
          </div>

          <div className="field">
            <label htmlFor="tax-rate">Tax rate (%)</label>
            <input
              id="tax-rate"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={doc.tax.rate}
              onChange={(e) =>
                updateField('tax', { ...doc.tax, rate: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="wh-label">Withholding tax label (optional, e.g. PPh 23)</label>
            <input
              id="wh-label"
              type="text"
              value={doc.tax.withholdingLabel}
              onChange={(e) =>
                updateField('tax', { ...doc.tax, withholdingLabel: e.target.value })
              }
              placeholder="PPh 23 (-2%)"
            />
          </div>

          <div className="field">
            <label htmlFor="wh-rate">Withholding deduction (%)</label>
            <input
              id="wh-rate"
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={doc.tax.withholdingRate}
              onChange={(e) =>
                updateField('tax', {
                  ...doc.tax,
                  withholdingRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="disc-mode">Discount type</label>
            <select
              id="disc-mode"
              value={doc.discountMode}
              onChange={(e) => updateField('discountMode', e.target.value as DiscountMode)}
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed amount ({doc.currency})</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="disc-val">
              Discount value ({doc.discountMode === 'percent' ? '%' : doc.currency})
            </label>
            <input
              id="disc-val"
              type="number"
              min="0"
              step={doc.discountMode === 'percent' ? '1' : doc.currency === 'IDR' ? '10000' : '1'}
              value={doc.discountValue}
              onChange={(e) =>
                updateField('discountValue', Math.max(0, Number(e.target.value) || 0))
              }
            />
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="sec-payment">
        <div className="card-head">
          <h2 id="sec-payment" className="card-title">Payment instructions & notes</h2>
        </div>

        <div className="field">
          <label htmlFor="pay-instructions">Payment instructions (Bank / Wise / QRIS details)</label>
          <textarea
            id="pay-instructions"
            rows={3}
            value={doc.paymentInstructions}
            onChange={(e) => updateField('paymentInstructions', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="doc-notes">Footer notes</label>
          <textarea
            id="doc-notes"
            rows={2}
            value={doc.notes}
            onChange={(e) => updateField('notes', e.target.value)}
          />
        </div>
      </section>
    </div>
  );
}
