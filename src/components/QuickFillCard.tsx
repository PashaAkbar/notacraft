import { useState } from 'react';
import type { InvoiceDocument } from '../types/invoice';
import { SAMPLE_BRIEFS, parseQuickBrief } from '../utils/smartParse';

interface QuickFillCardProps {
  issueDate: string;
  onApplyPatch: (patch: Partial<InvoiceDocument>, summaryText: string) => void;
}

export function QuickFillCard({ issueDate, onApplyPatch }: QuickFillCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [rawText, setRawText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const handleParse = (overrideText?: string) => {
    const input = overrideText ?? rawText;
    const result = parseQuickBrief(input, issueDate);
    if (result.error) {
      setFeedback({ kind: 'error', text: result.error });
      return;
    }
    const summaryText = `Filled ${result.summary.join(', ')}.`;
    setFeedback({ kind: 'info', text: summaryText });
    onApplyPatch(result.patch, summaryText);
  };

  const loadSample = (kind: 'usd' | 'idr') => {
    const text = SAMPLE_BRIEFS[kind];
    setRawText(text);
    setExpanded(true);
    handleParse(text);
  };

  return (
    <section className="card card-quickfill" aria-labelledby="sec-quickfill">
      <div className="card-head">
        <div>
          <h2 id="sec-quickfill" className="card-title">Quick fill from chat or notes</h2>
          <p className="card-subtitle">
            Paste a WhatsApp quote, Upwork scope, or itemized list to auto-fill client, currency,
            items, and tax locally.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-subtle btn-sm"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Hide' : 'Open'}
        </button>
      </div>

      <div className="quickfill-sample-row">
        <button type="button" className="btn btn-subtle btn-sm" onClick={() => loadSample('usd')}>
          Try USD sample
        </button>
        <button type="button" className="btn btn-subtle btn-sm" onClick={() => loadSample('idr')}>
          Try IDR WhatsApp sample
        </button>
      </div>

      {expanded && (
        <div className="quickfill-body">
          <div className="field">
            <label htmlFor="quickfill-input">Raw scope, chat quote, or line items</label>
            <textarea
              id="quickfill-input"
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'Client: Acme Studio (billing@acme.io)\nLanding page build - $350\nMobile QA pass - $100\nDue in 7 days'}
            />
          </div>

          <div className="quickfill-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleParse()}>
              Fill invoice from text
            </button>
            <button
              type="button"
              className="btn btn-subtle btn-sm"
              onClick={() => {
                setRawText('');
                setFeedback(null);
              }}
            >
              Clear
            </button>
          </div>

          {feedback && (
            <p
              className={`inline-feedback ${feedback.kind === 'error' ? 'is-error' : 'is-info'}`}
              role={feedback.kind === 'error' ? 'alert' : 'status'}
            >
              {feedback.text}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
