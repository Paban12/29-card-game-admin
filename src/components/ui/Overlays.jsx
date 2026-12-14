import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faTriangleExclamation, faCircleQuestion } from '@fortawesome/free-solid-svg-icons';

/** Close on Escape (and on outside mouse-down when `ref` is given) while `open`. */
export function useDismiss(open, onClose, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => e.key === 'Escape' && onClose();
    const down = (e) => ref?.current && !ref.current.contains(e.target) && onClose();
    window.addEventListener('keydown', key);
    if (ref) document.addEventListener('mousedown', down);
    return () => {
      window.removeEventListener('keydown', key);
      if (ref) document.removeEventListener('mousedown', down);
    };
  }, [open, onClose, ref]);
}

/** Generic dropdown: `trigger({open, toggle})` renders the button, children the menu. */
export function Dropdown({ trigger, children, align = 'right', wide, label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = () => setOpen(false);
  useDismiss(open, close, ref);
  return (
    <div className="dropdown" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o), close })}
      {open && (
        <div className={`dropdown-menu ${align === 'left' ? 'left' : ''} ${wide ? 'wide' : ''}`} role="menu" aria-label={label}
          onClick={(e) => { if (e.target.closest('[data-close]')) close(); }}>
          {typeof children === 'function' ? children({ close }) : children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, danger, onClick, children, ...rest }) {
  return (
    <button type="button" role="menuitem" data-close className={`menu-item ${danger ? 'danger' : ''}`} onClick={onClick} {...rest}>
      {icon && <FontAwesomeIcon icon={icon} fixedWidth />}{children}
    </button>
  );
}

export function Modal({ open, title, onClose, children, footer, size, icon, danger }) {
  useDismiss(open, onClose);
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${size === 'lg' ? 'lg' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {icon && <div className={`modal-icon ${danger ? 'danger' : ''}`}><FontAwesomeIcon icon={icon} /></div>}
        <h3>{title}</h3>
        {children}
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, title, onClose, children, wide }) {
  useDismiss(open, onClose);
  if (!open) return null;
  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className={`drawer ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="drawer-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><FontAwesomeIcon icon={faXmark} /></button>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

/** Confirm a destructive / audited action; `withReason` requires a reason that is passed to onConfirm. */
export function ConfirmationDialog({ open, title, message, confirmLabel = 'Confirm', danger, withReason, onConfirm, onCancel, busy }) {
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) setReason('');
  }, [open]);
  return (
    <Modal open={open} title={title} onClose={onCancel} danger={danger} icon={danger ? faTriangleExclamation : faCircleQuestion}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy || (withReason && !reason.trim())}
            onClick={() => onConfirm(reason.trim())}>
            {confirmLabel}
          </button>
        </>
      )}>
      <p>{message}</p>
      {withReason && (
        <textarea placeholder="Reason (recorded in the audit log)" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason" />
      )}
    </Modal>
  );
}
export const ConfirmModal = ConfirmationDialog;
