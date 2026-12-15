import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

const GAP = 6;
const isMobile = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 640px)').matches;

/**
 * Dropdown / action menu. `trigger({open, toggle, close})` renders the button, children the menu.
 * The menu is rendered in a portal with fixed positioning so table rows, overflow containers and stacking contexts can
 * never clip or cover it. It flips up / left near the screen edges, closes on outside click, scroll, resize and Esc
 * (focus returns to the trigger), supports arrow / Home / End / Enter keys, and becomes a bottom sheet on phones.
 */
export function Dropdown({ trigger, children, align = 'right', wide, label }) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [pos, setPos] = useState(null);
  const anchor = useRef(null);
  const menu = useRef(null);
  const close = useCallback((focusBack) => {
    setOpen(false);
    if (focusBack) anchor.current?.querySelector('button, [href], [tabindex]')?.focus();
  }, []);
  const toggle = () => { setSheet(isMobile()); setOpen((o) => !o); };

  useLayoutEffect(() => {
    if (!open || sheet || !anchor.current || !menu.current) return;
    const a = anchor.current.getBoundingClientRect();
    const m = menu.current.getBoundingClientRect();
    const vw = window.innerWidth; const vh = window.innerHeight;
    const up = a.bottom + GAP + m.height > vh - 8 && a.top - GAP - m.height >= 8;
    let left = align === 'left' ? a.left : a.right - m.width;
    left = Math.max(8, Math.min(left, vw - m.width - 8));
    const top = up ? a.top - GAP - m.height : Math.min(a.bottom + GAP, Math.max(8, vh - m.height - 8));
    setPos({ top, left, up });
  }, [open, sheet, align, children]);

  useEffect(() => {
    if (!open) { setPos(null); return undefined; }
    const items = () => [...(menu.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') || [])];
    const raf = requestAnimationFrame(() => items()[0]?.focus());
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key === 'Tab') { close(false); return; }
      const list = items();
      if (!list.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const i = list.indexOf(document.activeElement);
      let n = i;
      if (e.key === 'ArrowDown') n = i < 0 ? 0 : (i + 1) % list.length;
      if (e.key === 'ArrowUp') n = i < 0 ? list.length - 1 : (i - 1 + list.length) % list.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = list.length - 1;
      list[n].focus();
    };
    const down = (e) => { if (!menu.current?.contains(e.target) && !anchor.current?.contains(e.target)) close(false); };
    const scroll = (e) => { if (!(e.target instanceof Node) || !menu.current?.contains(e.target)) close(false); };
    const resize = () => close(false);
    document.addEventListener('keydown', key);
    document.addEventListener('mousedown', down);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key);
      document.removeEventListener('mousedown', down);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', resize);
    };
  }, [open, close]);

  const onMenuClick = (e) => { if (e.target.closest('[data-close]')) close(true); };
  const style = sheet ? undefined : (pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' });
  const cls = `dropdown-menu ${sheet ? 'sheet' : ''} ${pos?.up ? 'up' : ''} ${wide ? 'wide' : ''}`;
  return (
    <div className="dropdown" ref={anchor}>
      {trigger({ open, toggle, close })}
      {open && createPortal(
        <>
          {sheet && <div className="dropdown-backdrop" onClick={() => close(false)} />}
          <div ref={menu} className={cls} style={style} role="menu" aria-label={label} onClick={onMenuClick}>
            {sheet && <div className="sheet-grip" aria-hidden="true" />}
            {typeof children === 'function' ? children({ close }) : children}
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

export function MenuItem({ icon, danger, onClick, children, ...rest }) {
  return (
    <button type="button" role="menuitem" data-close className={`menu-item ${danger ? 'danger' : ''}`} onClick={onClick} {...rest}>
      <span className="menu-icon" aria-hidden="true">{icon && <FontAwesomeIcon icon={icon} fixedWidth />}</span>
      <span className="menu-label">{children}</span>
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
