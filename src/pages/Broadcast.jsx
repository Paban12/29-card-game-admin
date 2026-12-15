import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBullhorn, faCoins, faCopy, faPaperPlane, faRepeat, faTrash, faTriangleExclamation, faWrench, faXmark, faTag, faCircleInfo,
} from '@fortawesome/free-solid-svg-icons';
import broadcastApi from '../api/broadcastApi';
import useFormValidation from '../hooks/useFormValidation';
import { NumberField, SelectField, TextAreaField, TextField } from '../components/form/Fields';
import { useCan } from '../components/Can';
import {
  Badge, Card, ConfirmationDialog, DataTable, PageHeader, Toggle,
} from '../components/ui';
import {
  integer, max, maxLen, min, minLen, required, validDate,
} from '../utils/validators';
import { fmtDate } from '../utils/helpers';

export const KINDS = [
  { value: 'INFO', label: 'Info' },
  { value: 'PROMO', label: 'Promo' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'REWARD', label: 'Reward' },
];
const KIND_ICON = { INFO: faCircleInfo, PROMO: faTag, MAINTENANCE: faWrench, REWARD: faCoins };
const KIND_TONE = { INFO: 'primary', PROMO: 'warning', MAINTENANCE: 'danger', REWARD: 'success' };
const MODES = [
  { value: 'ALL', label: 'All active players (with optional filters)' },
  { value: 'SELECTED', label: 'Selected players' },
  { value: 'TEST', label: 'Test players only' },
];
const MAX_SELECTED = 200;

const SCHEMA = {
  kind: [required('Pick a message type')],
  title: [required('Give the announcement a title'), minLen(2), maxLen(120)],
  body: [maxLen(500)],
  coinReward: [
    (v, all) => (all.kind === 'REWARD' && (v === '' || v === undefined) ? 'Enter how many coins to give' : ''),
    (v, all) => (all.kind === 'REWARD' ? integer()(v) : ''),
    (v, all) => (all.kind === 'REWARD' ? min(1, 'Give at least 1 coin')(v) : ''),
    (v, all) => (all.kind === 'REWARD' ? max(5000, 'At most 5000 coins per player')(v) : ''),
  ],
  levelMin: [integer(), min(1, 'Level starts at 1'), max(1000)],
  levelMax: [integer(), min(1, 'Level starts at 1'), max(1000),
    (v, all) => (v !== '' && all.levelMin !== '' && Number(v) < Number(all.levelMin) ? 'Maximum level must not be below the minimum' : '')],
  topRank: [integer(), min(1, 'Rank starts at 1'), max(5000)],
  lastLoginFrom: [validDate()],
  lastLoginTo: [validDate(), (v, all) => (v && all.lastLoginFrom && new Date(v) < new Date(all.lastLoginFrom) ? 'Must be on or after the start date' : '')],
};
const BLANK = {
  kind: 'INFO', title: '', body: '', coinReward: '', mode: 'ALL', levelMin: '', levelMax: '', topRank: '', lastLoginFrom: '', lastLoginTo: '', onlyOnline: false,
};

/** Audience object the API expects, from the form values. */
export function buildAudience(v, selected) {
  if (v.mode === 'SELECTED') return { mode: 'SELECTED', userIds: selected.map((u) => u.id) };
  if (v.mode === 'TEST') return { mode: 'TEST' };
  const a = { mode: 'ALL' };
  ['levelMin', 'levelMax', 'topRank'].forEach((k) => { if (v[k] !== '' && v[k] !== undefined) a[k] = Number(v[k]); });
  if (v.lastLoginFrom) a.lastLoginFrom = new Date(`${v.lastLoginFrom}T00:00:00`).toISOString();
  if (v.lastLoginTo) a.lastLoginTo = new Date(`${v.lastLoginTo}T23:59:59`).toISOString();
  if (v.onlyOnline) a.onlyOnline = true;
  return a;
}
const dayOf = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '');

/** How the notification looks on a phone. */
export function PhonePreview({ kind, title, body, coins }) {
  return (
    <div className="phone" aria-label="Phone preview" data-testid="phone-preview">
      <div className="phone-notch" />
      <div className="phone-screen">
        <div className="phone-status"><span>9:41</span><span>29 Cards</span></div>
        <div className={`phone-note kind-${kind.toLowerCase()}`}>
          <div className="phone-note-icon"><FontAwesomeIcon icon={KIND_ICON[kind] || faBullhorn} /></div>
          <div className="phone-note-text">
            <b data-testid="preview-title">{title || 'Your title appears here'}</b>
            <span data-testid="preview-body">{body || 'The message appears here.'}</span>
            {kind === 'REWARD' && coins > 0 && <em className="phone-claim"><FontAwesomeIcon icon={faCoins} /> Claim {coins} coins</em>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Searchable multi-select of players. */
function UserPicker({ selected, onChange }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) { setFound([]); return undefined; }
    let alive = true;
    const t = setTimeout(() => {
      setSearching(true);
      broadcastApi.users(q.trim()).then((r) => { if (alive) setFound(r?.data || []); }).catch(() => { if (alive) setFound([]); }).finally(() => { if (alive) setSearching(false); });
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);
  const add = (u) => {
    if (selected.some((s) => s.id === u.id)) return;
    if (selected.length >= MAX_SELECTED) { toast.error(`Select at most ${MAX_SELECTED} players`); return; }
    onChange([...selected, u]);
  };
  return (
    <div className="user-picker">
      <div className="ff">
        <label htmlFor="picker-q">Find players</label>
        <input id="picker-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a username or email (2+ letters)" autoComplete="off" />
      </div>
      {searching && <p className="muted">Searching...</p>}
      {q.trim().length >= 2 && !searching && found.length === 0 && <p className="muted">No active player matches "{q.trim()}".</p>}
      {found.length > 0 && (
        <ul className="picker-results" role="listbox" aria-label="Search results">
          {found.map((u) => (
            <li key={u.id}>
              <button type="button" role="option" aria-selected={selected.some((s) => s.id === u.id)} onClick={() => add(u)}>
                <b>{u.username}</b> <small className="muted">{u.email}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="chips" aria-label="Selected players">
        {selected.map((u) => (
          <span className="chip" key={u.id}>{u.username}
            <button type="button" aria-label={`Remove ${u.username}`} onClick={() => onChange(selected.filter((s) => s.id !== u.id))}><FontAwesomeIcon icon={faXmark} /></button>
          </span>
        ))}
        {selected.length === 0 && <span className="muted">No players selected yet.</span>}
      </div>
    </div>
  );
}

/** Broadcast composer: audience, type, coin reward, phone preview, recipient count, confirm step and history. */
export default function Broadcast() {
  const canSend = useCan('broadcast.send');
  const canCoins = useCan('wallet.adjust');
  const [selected, setSelected] = useState([]);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null); // { count, total, capped, sample } | { error }
  const [history, setHistory] = useState({ rows: [], meta: null, loading: true, error: '' });
  const [page, setPage] = useState(1);
  const [row, setRow] = useState(null); // { action: 'resend' | 'delete', item }

  const form = useFormValidation({ initial: BLANK, schema: SCHEMA, onSubmit: async (v) => { setPending(v); } });
  const { values } = form;
  const { reset } = form;

  const audience = useMemo(() => buildAudience(values, selected), [values, selected]);
  const audienceKey = JSON.stringify(audience);
  const audienceErrors = ['levelMin', 'levelMax', 'topRank', 'lastLoginFrom', 'lastLoginTo'].some((k) => form.errors[k]);

  // live recipient count (debounced); never calls the server for an empty or invalid audience
  const seq = useRef(0);
  useEffect(() => {
    if (!canSend) return undefined;
    if (values.mode === 'SELECTED' && selected.length === 0) { setPreview({ count: 0, total: 0, sample: [] }); return undefined; }
    if (audienceErrors) { setPreview(null); return undefined; }
    const mine = ++seq.current;
    const t = setTimeout(() => {
      broadcastApi.preview(audience)
        .then((r) => { if (mine === seq.current) setPreview(r?.data || null); })
        .catch((e) => { if (mine === seq.current) setPreview({ error: e.message }); });
    }, 400);
    return () => clearTimeout(t);
  }, [audienceKey, audienceErrors, canSend]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadHistory = useCallback(() => broadcastApi.list({ page, limit: 8 })
    .then((r) => setHistory({ rows: r?.data || [], meta: r?.meta || null, loading: false, error: '' }))
    .catch((e) => setHistory((h) => ({ ...h, loading: false, error: e.message || 'Could not load history' }))), [page]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const coins = values.kind === 'REWARD' ? Number(values.coinReward) || 0 : 0;
  const recipients = preview && !preview.error ? preview.count : null;
  const send = async () => {
    setBusy(true);
    try {
      const res = await broadcastApi.send({
        title: pending.title, body: pending.body, kind: pending.kind, audience: buildAudience(pending, selected),
        ...(pending.kind === 'REWARD' ? { coinReward: Number(pending.coinReward) } : {}),
      });
      toast.success(`Broadcast sent to ${res.data.recipients} player${res.data.recipients === 1 ? '' : 's'}`);
      setPending(null); reset(BLANK); setSelected([]); setPage(1); loadHistory();
    } catch (e) {
      setPending(null);
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  const duplicate = (item) => {
    const a = item.audience || { mode: 'ALL' };
    reset({
      ...BLANK, kind: item.kind, title: item.title, body: item.body || '', coinReward: item.coinReward ? String(item.coinReward) : '', mode: a.mode,
      levelMin: a.levelMin ?? '', levelMax: a.levelMax ?? '', topRank: a.topRank ?? '', lastLoginFrom: dayOf(a.lastLoginFrom), lastLoginTo: dayOf(a.lastLoginTo), onlyOnline: Boolean(a.onlyOnline),
    });
    setSelected(a.mode === 'SELECTED' ? (a.userIds || []).map((id) => ({ id, username: `${id.slice(0, 8)}...` })) : []);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
    toast.info('Copied into the form. Edit and send.');
  };
  const confirmRow = async () => {
    setBusy(true);
    try {
      if (row.action === 'resend') { const r = await broadcastApi.resend(row.item.id); toast.success(`Resent to ${r.data.recipients} players`); } else {
        const r = await broadcastApi.remove(row.item.id); toast.success(`Deleted. ${r.data.recalledUnread} unread copies recalled.`);
      }
      setRow(null); loadHistory();
    } catch (e) { toast.error(e.message); setRow(null); } finally { setBusy(false); }
  };

  const columns = [
    { key: 'title', label: 'Broadcast', render: (r) => <><b>{r.title}</b>{r.body && <><br /><small className="muted">{r.body.slice(0, 70)}{r.body.length > 70 ? '...' : ''}</small></>}</> },
    { key: 'kind', label: 'Type', render: (r) => <Badge value={r.kind} tone={KIND_TONE[r.kind]} /> },
    { key: 'recipients', label: 'Sent to' },
    { key: 'coinReward', label: 'Coins', render: (r) => (r.coinReward ? `${r.coinReward} (${r.claimed || 0} claimed)` : '-') },
    { key: 'createdAt', label: 'Sent', render: (r) => fmtDate(r.createdAt) },
  ];
  const rowActions = (r) => [
    { label: 'Duplicate as template', icon: faCopy, hidden: !canSend, onClick: () => duplicate(r) },
    { label: 'Resend', icon: faRepeat, hidden: !canSend, onClick: () => setRow({ action: 'resend', item: r }) },
    { label: 'Delete', icon: faTrash, danger: true, hidden: !canSend, onClick: () => setRow({ action: 'delete', item: r }) },
  ];

  return (
    <>
      <PageHeader title="Broadcast" subtitle="Send an in-app announcement to players. It appears in their notifications." />
      {canSend && (
        <div className="broadcast-grid">
          <Card title="New broadcast" className="reveal">
            <form className="form" onSubmit={form.handleSubmit} noValidate aria-label="Broadcast form">
              <SelectField label="Message type" f={form.field('kind')} options={KINDS} />
              <TextField label="Title" f={form.field('title')} maxLength={120} placeholder="e.g. Double XP this weekend" hint={`${values.title.length}/120`} />
              <TextAreaField label="Message (optional)" f={form.field('body')} maxLength={500} rows={4} hint={`${values.body.length}/500`} />
              {values.kind === 'REWARD' && (
                <NumberField label="Coins each player can claim (once)" f={form.field('coinReward')} min="1" max="5000" disabled={!canCoins}
                  hint={canCoins ? 'Players tap Claim in their notification. Limit: 5000 each, 1,000,000 per broadcast.' : 'Attaching coins needs the wallet.adjust permission.'} />
              )}
              <SelectField label="Audience" f={form.field('mode')} options={MODES} />
              {values.mode === 'ALL' && (
                <fieldset className="audience-filters">
                  <legend>Optional filters</legend>
                  <div className="grid-2">
                    <NumberField label="Level from" f={form.field('levelMin')} min="1" />
                    <NumberField label="Level to" f={form.field('levelMax')} min="1" />
                    <NumberField label="Top ranked players (leaderboard top N)" f={form.field('topRank')} min="1" />
                    <span />
                    <TextField label="Last login from" f={form.field('lastLoginFrom')} type="date" />
                    <TextField label="Last login to" f={form.field('lastLoginTo')} type="date" />
                  </div>
                  <Toggle label="Only players online right now" checked={values.onlyOnline} onChange={(v) => form.setValue('onlyOnline', v)} />
                </fieldset>
              )}
              {values.mode === 'SELECTED' && <UserPicker selected={selected} onChange={setSelected} />}
              {values.mode === 'TEST' && <p className="muted">Test players are accounts whose username starts with "test".</p>}
              <div className="recipient-preview" role="status" aria-live="polite" data-testid="recipient-preview">
                {preview === null && <span className="muted">Recipient count appears here.</span>}
                {preview?.error && <span className="field-error"><FontAwesomeIcon icon={faTriangleExclamation} /> {preview.error}</span>}
                {preview && !preview.error && (
                  <>
                    <b>{preview.count}</b> player{preview.count === 1 ? '' : 's'} will receive this
                    {preview.capped && <span className="field-error"> (limit {preview.cap}; {preview.total - preview.count} more match but will not be notified)</span>}
                    {preview.sample?.length > 0 && <small className="muted"> e.g. {preview.sample.map((s) => s.username).join(', ')}</small>}
                  </>
                )}
              </div>
              <p className="muted">Scheduled sending is not available yet: broadcasts go out immediately.</p>
              <button className="btn btn-primary" disabled={form.submitting || recipients === 0}><FontAwesomeIcon icon={faPaperPlane} /> Review and send</button>
            </form>
          </Card>
          <Card title="Phone preview">
            <PhonePreview kind={values.kind} title={values.title} body={values.body} coins={coins} />
          </Card>
        </div>
      )}
      <Card title="History">
        <DataTable columns={columns} rows={history.rows} loading={history.loading} error={history.error} onRetry={loadHistory} empty="No broadcasts sent yet"
          rowActions={canSend ? rowActions : undefined} meta={history.meta} onPage={setPage} />
      </Card>
      <ConfirmationDialog open={Boolean(pending)} title="Send this broadcast?" confirmLabel={`Send to ${recipients ?? '?'} player${recipients === 1 ? '' : 's'}`} busy={busy}
        message={pending ? `"${pending.title}" (${pending.kind.toLowerCase()}) will be sent to ${recipients ?? 'the selected'} player${recipients === 1 ? '' : 's'}${pending.kind === 'REWARD' ? `, each able to claim ${pending.coinReward} coins once (${(recipients || 0) * Number(pending.coinReward)} coins in total)` : ''}. It cannot be unsent once opened, and is recorded in the audit log.` : ''}
        onConfirm={send} onCancel={() => setPending(null)} />
      <ConfirmationDialog open={Boolean(row)} danger={row?.action === 'delete'} busy={busy} onCancel={() => setRow(null)} onConfirm={confirmRow}
        title={row?.action === 'delete' ? 'Delete this broadcast?' : 'Resend this broadcast?'} confirmLabel={row?.action === 'delete' ? 'Delete' : 'Resend'}
        message={row ? (row.action === 'delete' ? `"${row.item.title}" is removed from the history and copies players have not opened yet are recalled. Opened ones and claimed coins stay.` : `"${row.item.title}" will be sent again to everyone who matches its audience now.`) : ''} />
    </>
  );
}
