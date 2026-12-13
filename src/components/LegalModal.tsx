import { CloseIcon } from './Icons';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LegalModal({ isOpen, onClose }: LegalModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-panel modal-panel-narrow"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <h2 id="legal-modal-title" className="drawer-title">Privacy & Terms</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close privacy and terms dialog"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="modal-body legal-copy">
          <h3>Local-first privacy</h3>
          <p>
            NotaCraft runs entirely inside your web browser. Your client names, amounts, tax
            numbers, and saved invoice drafts are stored only in your browser&apos;s localStorage
            and are never uploaded to a remote server.
          </p>

          <h3>Backups and tax responsibility</h3>
          <p>
            Clearing browser site data removes saved drafts, so export a JSON backup periodically.
            Tax calculations (PPN, PPh 23, VAT, GST) are provided as arithmetic helpers; verify
            final tax reporting against your local regulations before issuing official filings.
          </p>
        </div>
      </div>
    </div>
  );
}
