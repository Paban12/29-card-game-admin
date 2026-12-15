import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faRightToBracket, faGamepad, faCoins, faBagShopping, faGift, faMedal, faBolt, faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { historyApi } from '../../api/historyApi';
import { EmptyState, FilterDropdown, LoadingSkeleton, Pagination } from '../ui';
import { DateField } from '../form/Fields';
import useFormValidation from '../../hooks/useFormValidation';
import { notBefore, validateAll, validDate } from '../../utils/validators';
import { fmtDate } from '../../utils/helpers';

const ICONS = { login: faRightToBracket, game: faGamepad, coin: faCoins, purchase: faBagShopping, reward: faGift, achievement: faMedal, activity: faBolt };
export const TIMELINE_TYPES = [
  { value: 'login', label: 'Logins' }, { value: 'game', label: 'Games' }, { value: 'coin', label: 'Coin changes' }, { value: 'purchase', label: 'Purchases' },
  { value: 'reward', label: 'Rewards' }, { value: 'achievement', label: 'Achievements' }, { value: 'activity', label: 'Other activity' },
];
const SCHEMA = { from: [validDate()], to: [validDate(), notBefore('from')] };

/** Per-player activity timeline (logins, games, coin changes, purchases, rewards, achievements). Real data from /admin/users/:id/timeline. */
export default function PlayerTimeline({ userId }) {
  const [q, setQ] = useState({ type: '', from: '', to: '', page: 1, limit: 10 });
  const [state, setState] = useState({ status: 'loading', items: [], meta: null, error: null });
  const dates = useFormValidation({ initial: { from: '', to: '' }, schema: SCHEMA, onSubmit: async () => true });
  const { from, to } = dates.values;

  useEffect(() => {
    if (Object.keys(validateAll(SCHEMA, { from, to })).length) return;
    setQ((p) => (p.from === from && p.to === to ? p : { ...p, from, to, page: 1 }));
  }, [from, to]);

  const load = useCallback(() => {
    let live = true;
    setState((s) => ({ ...s, status: 'loading' }));
    historyApi.timeline(userId, q)
      .then((r) => live && setState({ status: 'ok', items: r.data || [], meta: r.meta, error: null }))
      .catch((e) => live && setState({ status: 'failed', items: [], meta: null, error: e.message }));
    return () => { live = false; };
  }, [userId, q]);
  useEffect(() => load(), [load]);

  return (
    <div className="timeline-wrap" data-testid="player-timeline">
      <div className="toolbar">
        <FilterDropdown label="Activity type" value={q.type} onChange={(type) => setQ({ ...q, type, page: 1 })} allLabel="All activity" options={TIMELINE_TYPES} />
        <DateField label="From" f={dates.field('from')} />
        <DateField label="To" f={dates.field('to')} />
      </div>
      {state.status === 'loading' && <LoadingSkeleton lines={5} />}
      {state.status === 'failed' && <EmptyState icon={faTriangleExclamation} title="Could not load the timeline" message={state.error}
        action={<button type="button" className="btn btn-outline btn-sm" onClick={load}>Retry</button>} />}
      {state.status === 'ok' && state.items.length === 0 && <EmptyState title="No activity yet" message="Nothing matches these filters for this player." />}
      {state.status === 'ok' && state.items.length > 0 && (
        <ol className="timeline">
          {state.items.map((it, i) => (
            <li key={it.id} className={`tl-${it.type}`} style={{ '--i': i }}>
              <span className="tl-dot"><FontAwesomeIcon icon={ICONS[it.type] || faBolt} /></span>
              <div>
                <strong>{it.type === 'game' && it.ref ? <Link to={`/games/${it.ref}`}>{it.title}</Link> : it.title}</strong>
                {it.detail && <small className="muted"> {it.detail}</small>}
                {typeof it.balanceAfter === 'number' && <small className="muted"> (balance {it.balanceAfter})</small>}
              </div>
              <time className="muted">{fmtDate(it.at)}</time>
            </li>
          ))}
        </ol>
      )}
      {state.status === 'ok' && <Pagination meta={state.meta} onPage={(page) => setQ({ ...q, page })} />}
    </div>
  );
}
