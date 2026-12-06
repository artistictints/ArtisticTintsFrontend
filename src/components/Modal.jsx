import { useEffect, useRef } from 'react';

export default function Modal({ open, title, subtitle, onClose, children, wide = false }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector('.admin-modal-body input, .admin-modal-body select, .admin-modal-body textarea, .admin-modal-body button')?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="admin-modal-title"
        aria-modal="true"
        className={`admin-modal${wide ? ' admin-modal--wide' : ''}`}
        ref={panelRef}
        role="dialog"
      >
        <header className="admin-modal-header">
          <div>
            <span className="shop-eyebrow">ARTISTIC TINTS · ADMIN</span>
            <h2 id="admin-modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button aria-label="Close dialog" className="admin-modal-close" onClick={onClose} type="button">
            ×
          </button>
        </header>
        <div className="admin-modal-body">{children}</div>
      </section>
    </div>
  );
}
