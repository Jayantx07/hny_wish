import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { OpenMemoryPayload } from '../world/GardenEngine';

interface MemoryModalProps {
  memory: OpenMemoryPayload;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({ memory, onClose, onNavigate }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') onClose();
      else if (e.key === 'ArrowLeft') onNavigate((memory.index + memory.total - 1) % memory.total);
      else if (e.key === 'ArrowRight') onNavigate((memory.index + 1) % memory.total);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [memory.index, memory.total, onClose, onNavigate]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="memory-card" onClick={(e) => e.stopPropagation()}>
        <div className="memory-card-photo-wrap">
          <img
            src={memory.photoUrl}
            alt={`${memory.month.label} memory`}
            className="memory-card-photo"
          />
        </div>
        <div className="memory-card-meta">
          <div className="memory-card-month">
            {memory.month.label}
            <span className="memory-card-year">
              {String(memory.index + 1).padStart(2, '0')} · 2026
            </span>
          </div>
          <p className="memory-card-caption">{memory.month.caption}</p>
          <p className="memory-card-note">{memory.month.note}</p>
        </div>
      </div>

      <div className="modal-nav-row" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-link-btn"
          onClick={() => onNavigate((memory.index + memory.total - 1) % memory.total)}
        >
          <ChevronLeft size={16} /> Prev
        </button>
        <button type="button" className="modal-link-btn" onClick={onClose}>
          Close
        </button>
        <button
          type="button"
          className="modal-link-btn"
          onClick={() => onNavigate((memory.index + 1) % memory.total)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
