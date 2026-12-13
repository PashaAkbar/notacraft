import type { DocumentKind, InvoiceDocument } from '../types/invoice';
import { computeTotals, formatMoney } from '../utils/invoiceMath';

interface InvoicePreviewProps {
  doc: InvoiceDocument;
  isPro: boolean;
}

const KIND_TITLES: Record<DocumentKind, string> = {
  invoice: 'INVOICE',
  receipt: 'RECEIPT',
  quotation: 'QUOTATION',
};

const STATUS_LABELS: Record<InvoiceDocument['status'], string> = {
  unpaid: 'UNPAID',
  paid: 'PAID',
  draft: 'DRAFT',
};

function formatHumanDate(iso: string): string {
  if (!iso) return 'Not set';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function InvoicePreview({ doc, isPro }: InvoicePreviewProps) {
  const totals = computeTotals(doc);
  const activeStyle = isPro ? doc.paperStyle : 'classic';

  return (
    <article
      className={`paper-sheet paper-style-${activeStyle}`}
      aria-label="Live A4 invoice preview"
    >
      <header className="paper-header">
        <div className="paper-brand-col">
          <p className="paper-doc-kind">{KIND_TITLES[doc.kind]}</p>
          <h2 className="paper-sender-name">
            {doc.senderName.trim() || '[Your Name or Studio]'}
          </h2>
          {doc.senderEmail.trim() && <p className="paper-meta-line">{doc.senderEmail}</p>}
          {doc.senderAddress.trim() && (
            <p className="paper-meta-line paper-multiline">{doc.senderAddress}</p>
          )}
          {doc.senderTaxId.trim() && (
            <p className="paper-meta-line paper-mono">Tax ID / NPWP: {doc.senderTaxId}</p>
          )}
        </div>

        <div className="paper-id-col">
          <span className={`paper-status-tag status-${doc.status}`}>
            {STATUS_LABELS[doc.status]}
          </span>
          <dl className="paper-meta-grid">
            <div>
              <dt>Number</dt>
              <dd className="paper-mono">{doc.invoiceNumber.trim() || 'INV-0001'}</dd>
            </div>
            <div>
              <dt>Issued</dt>
              <dd className="paper-mono">{formatHumanDate(doc.issueDate)}</dd>
            </div>
            <div>
              <dt>{doc.kind === 'quotation' ? 'Valid until' : 'Due date'}</dt>
              <dd className="paper-mono">{formatHumanDate(doc.dueDate)}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd className="paper-mono">{doc.currency}</dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="paper-billto" aria-label="Recipient details">
        <p className="paper-section-kicker">Billed to</p>
        <p className="paper-client-name">
          {doc.clientName.trim() || '[Client Name or Company]'}
        </p>
        {doc.clientEmail.trim() && <p className="paper-meta-line">{doc.clientEmail}</p>}
        {doc.clientAddress.trim() && (
          <p className="paper-meta-line paper-multiline">{doc.clientAddress}</p>
        )}
      </section>

      <section className="paper-items-wrap" aria-label="Line items">
        <table className="paper-table">
          <thead>
            <tr>
              <th scope="col" className="col-desc">Description</th>
              <th scope="col" className="col-num">Qty</th>
              <th scope="col" className="col-num">Rate</th>
              <th scope="col" className="col-num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length === 0 ? (
              <tr>
                <td colSpan={4} className="paper-empty-row">
                  No line items yet. Add at least one item in the editor.
                </td>
              </tr>
            ) : (
              doc.items.map((item) => {
                const rowAmount = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                return (
                  <tr key={item.id}>
                    <td className="col-desc">
                      <span className="paper-item-title">
                        {item.description.trim() || 'Untitled service or item'}
                      </span>
                      {item.details.trim() && (
                        <span className="paper-item-sub">{item.details}</span>
                      )}
                    </td>
                    <td className="col-num paper-mono">{item.quantity}</td>
                    <td className="col-num paper-mono">
                      {formatMoney(item.unitPrice, doc.currency)}
                    </td>
                    <td className="col-num paper-mono">
                      {formatMoney(rowAmount, doc.currency)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <section className="paper-summary-row" aria-label="Totals and payment details">
        <div className="paper-payment-block">
          {doc.paymentInstructions.trim() && (
            <>
              <p className="paper-section-kicker">Payment instructions</p>
              <p className="paper-notes-text paper-multiline">{doc.paymentInstructions}</p>
            </>
          )}
          {doc.notes.trim() && (
            <div className="paper-notes-spacer">
              <p className="paper-section-kicker">Notes</p>
              <p className="paper-notes-text paper-multiline">{doc.notes}</p>
            </div>
          )}
        </div>

        <dl className="paper-totals">
          <div className="total-line">
            <dt>Subtotal</dt>
            <dd className="paper-mono">{formatMoney(totals.subtotal, doc.currency)}</dd>
          </div>

          {totals.discountAmount > 0 && (
            <div className="total-line">
              <dt>
                Discount
                {doc.discountMode === 'percent' ? ` (${doc.discountValue}%)` : ''}
              </dt>
              <dd className="paper-mono">
                -{formatMoney(totals.discountAmount, doc.currency)}
              </dd>
            </div>
          )}

          {totals.taxAmount > 0 && (
            <div className="total-line">
              <dt>{doc.tax.label || `Tax (${doc.tax.rate}%)`}</dt>
              <dd className="paper-mono">{formatMoney(totals.taxAmount, doc.currency)}</dd>
            </div>
          )}

          {totals.withholdingAmount > 0 && (
            <div className="total-line">
              <dt>{doc.tax.withholdingLabel || `Withholding (-${doc.tax.withholdingRate}%)`}</dt>
              <dd className="paper-mono">
                -{formatMoney(totals.withholdingAmount, doc.currency)}
              </dd>
            </div>
          )}

          <div className="total-line total-grand">
            <dt>{doc.kind === 'receipt' ? 'Total Paid' : 'Total Due'}</dt>
            <dd className="paper-mono">{formatMoney(totals.total, doc.currency)}</dd>
          </div>
        </dl>
      </section>

      {!isPro && (
        <footer className="paper-credit">
          Generated locally with NotaCraft (zero server storage)
        </footer>
      )}
    </article>
  );
}
