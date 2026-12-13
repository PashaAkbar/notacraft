import { useState } from 'react';
import { CHECKOUT_CONFIG, verifyProLicenseKey } from '../config/checkout';
import { CloseIcon, KeyIcon } from './Icons';

interface ProModalProps {
  isOpen: boolean;
  isPro: boolean;
  activeKey: string;
  onClose: () => void;
  onActivate: (key: string) => void;
  onDeactivate: () => void;
}

export function ProModal({
  isOpen,
  isPro,
  activeKey,
  onClose,
  onActivate,
  onDeactivate,
}: ProModalProps) {
  const [keyInput, setKeyInput] = useState(activeKey);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim().toUpperCase();
    if (!trimmed) {
      setFeedback({ kind: 'error', text: 'Enter your license key (format: NC-PRO-XXXX-XXXX).' });
      return;
    }
    if (!verifyProLicenseKey(trimmed)) {
      setFeedback({
        kind: 'error',
        text: 'License key is not valid. Check for typos and try again.',
      });
      return;
    }
    onActivate(trimmed);
    setFeedback({ kind: 'info', text: 'NotaCraft Pro unlocked on this browser.' });
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pro-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <h2 id="pro-modal-title" className="drawer-title">
              {isPro ? 'NotaCraft Pro is active' : 'NotaCraft Pro (One-Time Unlock)'}
            </h2>
            <p className="drawer-sub">
              Core invoicing, multi-currency math, and PDF export stay free with no account required.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Pro dialog"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="modal-body">
          <div className="pro-compare">
            <div className="pro-col">
              <h3 className="pro-col-title">Included Free</h3>
              <ul className="plain-list">
                <li>Unlimited invoices, receipts, and quotations</li>
                <li>USD, IDR, EUR, GBP, and SGD formatting</li>
                <li>PPN, PPh 23, VAT, GST, and discount calculations</li>
                <li>Clean A4 PDF export and JSON backup/restore</li>
                <li>1 saved sender profile</li>
              </ul>
            </div>

            <div className="pro-col pro-col-highlight">
              <h3 className="pro-col-title">
                Pro Unlock ({CHECKOUT_CONFIG.usdPriceLabel} / {CHECKOUT_CONFIG.idrPriceLabel})
              </h3>
              <ul className="plain-list">
                <li>Export all saved invoices to Excel-ready CSV ledger</li>
                <li>Remove the "Generated locally with NotaCraft" footer line</li>
                <li>2 additional print styles: Swiss Ledger and Executive Band</li>
                <li>Multiple saved sender profiles (Personal, Studio, PT/CV)</li>
                <li>Offline license key, zero monthly subscription</li>
              </ul>
            </div>
          </div>

          {!isPro && (
            <div className="checkout-links">
              {CHECKOUT_CONFIG.globalUsdUrl ? (
                <a
                  href={CHECKOUT_CONFIG.globalUsdUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  Buy Pro ({CHECKOUT_CONFIG.usdPriceLabel})
                </a>
              ) : (
                <span className="checkout-note">
                  Global USD checkout URL: configure in <code>src/config/checkout.ts</code> (Lemon
                  Squeezy / Gumroad).
                </span>
              )}

              {CHECKOUT_CONFIG.indonesiaIdrUrl ? (
                <a
                  href={CHECKOUT_CONFIG.indonesiaIdrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-subtle"
                >
                  Beli Pro IDR ({CHECKOUT_CONFIG.idrPriceLabel})
                </a>
              ) : (
                <span className="checkout-note">
                  Indonesia IDR checkout URL: configure in <code>src/config/checkout.ts</code>{' '}
                  (Lynk.id / Mayar.id QRIS).
                </span>
              )}
            </div>
          )}

          <form className="license-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="pro-key-input">Already have a license key?</label>
              <div className="license-row">
                <input
                  id="pro-key-input"
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="NC-PRO-XXXX-XXXX"
                  className="paper-mono"
                />
                <button type="submit" className="btn btn-primary">
                  <KeyIcon />
                  <span>{isPro ? 'Update key' : 'Activate'}</span>
                </button>
              </div>
            </div>

            {feedback && (
              <p
                className={`inline-feedback ${feedback.kind === 'error' ? 'is-error' : 'is-info'}`}
                role={feedback.kind === 'error' ? 'alert' : 'status'}
              >
                {feedback.text}
              </p>
            )}

            {isPro && (
              <div className="license-deactivate">
                <button type="button" className="btn btn-subtle btn-sm" onClick={onDeactivate}>
                  Remove license from this browser
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
