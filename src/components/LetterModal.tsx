import React, { useEffect } from 'react';
import { SITE_CONFIG } from '../config';

interface LetterModalProps {
  onClose: () => void;
}

const CornerFlourish: React.FC<{ className: string }> = ({ className }) => (
  <svg
    className={`letter-flourish ${className}`}
    viewBox="0 0 80 80"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M6 72C12 42 36 16 74 8"
      stroke="#8f6460"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M22 44C14 40 12 31 18 26C24 21 30 28 22 44Z"
      fill="#cf8c9a"
      fillOpacity="0.48"
    />
    <path
      d="M44 22C42 12 49 9 54 14C59 19 52 26 44 22Z"
      fill="#9ab08e"
      fillOpacity="0.52"
    />
    <circle cx="14" cy="14" r="5" fill="#d88295" fillOpacity="0.65" />
    <circle cx="14" cy="14" r="2" fill="#f5d494" />
  </svg>
);

export const LetterModal: React.FC<LetterModalProps> = ({ onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="letter-frame" onClick={(e) => e.stopPropagation()}>
        <div className="letter-specks" />
        <CornerFlourish className="tl" />
        <CornerFlourish className="br" />

        <div className="letter-paper">
          <div className="letter-header">
          <h2 className="letter-title">{SITE_CONFIG.letterTitle}</h2>
          <p className="letter-subtitle">{SITE_CONFIG.letterSubtitle}</p>
          <div className="letter-divider" aria-hidden="true">
            <span />
            <span className="letter-divider-heart">♡</span>
            <span />
          </div>
        </div>

        <h3 className="letter-salutation">{SITE_CONFIG.letterSalutation}</h3>

        <div className="letter-body">
          {SITE_CONFIG.letterBlocks.map((block, i) => {
            if (block.type === 'poem') {
              return (
                <blockquote key={i} className="letter-poem">
                  {block.lines.map((line, li) => (
                    <span key={li} className="letter-poem-line">
                      {line}
                    </span>
                  ))}
                </blockquote>
              );
            }
            if (block.type === 'emphasis') {
              return (
                <p key={i} className="letter-emphasis">
                  {block.text}
                </p>
              );
            }
            if (block.type === 'italic') {
              return (
                <p key={i} className="letter-couplet">
                  {block.lines.map((line, li) => (
                    <span key={li} className="letter-poem-line">
                      {line}
                    </span>
                  ))}
                </p>
              );
            }
            return <p key={i}>{block.text}</p>;
          })}
        </div>

        <div className="letter-signoff">
          <p className="letter-signoff-lead">{SITE_CONFIG.letterSignoffLead}</p>
          <p className="letter-closing">{SITE_CONFIG.letterClosing}</p>
          <div className="letter-signature-row">
            <span className="letter-signature">{SITE_CONFIG.senderName} ❤️</span>
            <span className="wax-seal" aria-hidden="true">
              ♥
            </span>
          </div>
        </div>
        </div>
      </div>

      <div className="modal-nav-row" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-link-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};
