import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faInbox } from '@fortawesome/free-solid-svg-icons';
import { fmtDate } from '../../utils/helpers';
import { CardFan } from '../cards/PlayingCard';

const SUCCESS = /^(ACTIVE|PLAYING|ONLINE|COMPLETED|ENABLED|TRUE|OPEN|MADE|YES|LIVE|GAME_PLAYING)$/i;
const WARNING = /^(WAITING|STARTING|PENDING|BIDDING|DOUBLING|GAME_BIDDING|REVIEW)/i;
const DANGER = /^(BLOCKED|CANCELLED|CANCELED|OFFLINE|FALSE|FAILED|REJECTED|CLOSED|NO)$/i;
const NEUTRAL = /^(INACTIVE|DISABLED)$/i;

/** Maps any status string to a badge tone. */
export const toneFor = (value) => {
  const v = String(value);
  if (NEUTRAL.test(v)) return 'neutral';
  if (SUCCESS.test(v)) return 'success';
  if (DANGER.test(v)) return 'danger';
  if (WARNING.test(v)) return 'warning';
  if (/^x\d/i.test(v) || /^(STANDARD|SEVENTH_CARD|JOKER)$/i.test(v)) return 'primary';
  return 'neutral';
};

export function StatusBadge({ value, tone }) {
  if (value === undefined || value === null || value === '') return <span className="muted">-</span>;
  return <span className={`badge badge-${tone || toneFor(value)}`}>{String(value)}</span>;
}
export const Badge = StatusBadge;

export function Spinner() {
  return <div className="spinner" role="status" aria-label="Loading" />;
}

/** Shimmering placeholder. `lines` stacked text lines, or a block when `height` is given. */
export function LoadingSkeleton({ lines = 3, height, className = '' }) {
  if (height) return <span className={`skeleton ${className}`} style={{ height }} aria-hidden="true" />;
  return (
    <div role="status" aria-label="Loading" className={className}>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="skeleton line" style={{ width: `${100 - (i % 3) * 14}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = faInbox, title = 'Nothing here yet', message, action, className = '', cards }) {
  return (
    <div className={`empty-state ${className}`}>
      {cards ? <CardFan cards={cards} width={34} /> : <span className="empty-icon"><FontAwesomeIcon icon={icon} /></span>}
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <h3>{title}</h3>
          <div className="card-actions">{actions}</div>
        </header>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div><h2 className="sr-only">{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>
      <div className="page-actions">{actions}</div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} className={value === t.key ? 'active' : ''} onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Labelled form control wrapper with validation message. */
export function Field({ label, error, hint, className = '', children }) {
  return (
    <label className={className}>
      {label}
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </label>
  );
}

/** Switch toggle (native checkbox styled as a switch by `label.check`). */
export function Toggle({ label, checked, onChange, disabled, ariaLabel }) {
  return (
    <label className="check">
      <input type="checkbox" aria-label={ariaLabel || (typeof label === 'string' ? label : undefined)} checked={Boolean(checked)} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const cell = (v) => {
  if (v === null || v === undefined) return '-';
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return fmtDate(v);
  return String(v);
};

/** Renders any array of objects with columns inferred from keys. */
export function MiniTable({ rows = [], empty = 'Nothing recorded' }) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return <p className="muted">{empty}</p>;
  const keys = [...new Set(list.slice(0, 20).flatMap((r) => (typeof r === 'object' && r ? Object.keys(r) : ['value'])))];
  return (
    <div className="table-wrap">
      <table className="table compact stack">
        <thead><tr>{keys.map((k) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody>
          {list.map((r, i) => (
            <tr key={i}>{keys.map((k) => <td key={k} data-label={k}>{cell(typeof r === 'object' && r ? r[k] : r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KeyValues({ data = {}, keys }) {
  const entries = (keys || Object.keys(data)).filter((k) => data[k] !== undefined && typeof data[k] !== 'function');
  return (
    <dl className="kv">
      {entries.map((k) => (
        <div key={k}><dt>{k}</dt><dd>{cell(data[k])}</dd></div>
      ))}
    </dl>
  );
}

export function Avatar({ name = '?', size, online }) {
  return (
    <span className={`avatar ${size || ''}`} aria-hidden="true">
      {String(name).slice(0, 1).toUpperCase()}
      {online !== undefined && <i className={`presence ${online ? 'on' : ''}`} />}
    </span>
  );
}
