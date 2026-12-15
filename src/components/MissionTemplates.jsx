import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown, faArrowUp, faEllipsisVertical, faPen, faPlus, faTrash, faPowerOff } from '@fortawesome/free-solid-svg-icons';
import rewardsAdminApi from '../api/rewardsAdminApi';
import useFormValidation from '../hooks/useFormValidation';
import { NumberField, SelectField, TextAreaField, TextField } from './form/Fields';
import {
  Badge, Card, ConfirmationDialog, Dropdown, MenuItem, Modal,
} from './ui';
import { useCan } from './Can';
import {
  integer, max, maxLen, min, minLen, notBefore, required, validDate,
} from '../utils/validators';

/** Only metrics the game server records today (backend MISSION_METRICS). */
export const METRICS = [
  { value: 'GAMES_PLAYED', label: 'Play games' },
  { value: 'GAMES_WON', label: 'Win games' },
  { value: 'ROUNDS_WON', label: 'Win rounds' },
  { value: 'JACK_TRICKS', label: 'Win tricks with a Jack' },
  { value: 'BID_20', label: 'Win the auction with a bid of 20+' },
];
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
const TONE = { EASY: 'success', MEDIUM: 'warning', HARD: 'danger' };
const metricLabel = (m) => METRICS.find((x) => x.value === m)?.label || m;

const SCHEMA = {
  title: [required('Give the mission a title'), minLen(2), maxLen(80)],
  description: [required('Describe what the player must do'), minLen(2), maxLen(255)],
  metric: [required('Pick what is counted')],
  target: [required('Enter a target'), integer(), min(1, 'Target must be at least 1'), max(1000, 'Target must be at most 1000')],
  rewardCoins: [required('Enter the coin reward (0 for none)'), integer(), min(0, 'Coins cannot be negative'), max(100000, 'At most 100000 coins')],
  xpReward: [integer(), min(0, 'XP cannot be negative'), max(10000, 'At most 10000 XP')],
  difficulty: [required('Pick a difficulty')],
  startDate: [validDate()],
  endDate: [validDate(), notBefore('startDate', 'the start date')],
};
const blank = { title: '', description: '', metric: 'GAMES_PLAYED', target: '1', rewardCoins: '50', xpReward: '0', difficulty: 'EASY', startDate: '', endDate: '' };

function TemplateForm({ open, template, onClose, onSaved }) {
  const editing = Boolean(template);
  const form = useFormValidation({
    initial: blank,
    schema: SCHEMA,
    successMessage: undefined,
    onSubmit: async (v) => {
      const body = {
        title: v.title, description: v.description, target: Number(v.target), rewardCoins: Number(v.rewardCoins), xpReward: Number(v.xpReward || 0),
        difficulty: v.difficulty, startDate: v.startDate || '', endDate: v.endDate || '',
      };
      const res = editing
        ? await rewardsAdminApi.updateMissionTemplate(template.key, body)
        : await rewardsAdminApi.createMissionTemplate({ ...body, metric: v.metric });
      toast.success(editing ? 'Mission updated' : 'Mission created');
      onSaved(res?.data);
    },
  });
  const { reset } = form;
  useEffect(() => {
    if (!open) return;
    reset(template ? {
      title: template.title, description: template.description, metric: template.metric, target: String(template.target), rewardCoins: String(template.rewardCoins),
      xpReward: String(template.xpReward || 0), difficulty: template.difficulty || 'EASY', startDate: template.startDate || '', endDate: template.endDate || '',
    } : blank);
  }, [open, template]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open={open} title={editing ? 'Edit mission' : 'New mission'} onClose={onClose} size="lg"
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="mission-form" className="btn btn-primary" disabled={form.submitting}>{editing ? 'Save mission' : 'Create mission'}</button>
        </>
      )}>
      <form id="mission-form" className="form" onSubmit={form.handleSubmit} noValidate aria-label="Mission form">
        <TextField label="Title" f={form.field('title')} maxLength={80} placeholder="e.g. Round master" />
        <TextAreaField label="Description" f={form.field('description')} maxLength={255} rows={2} />
        <SelectField label="What is counted" f={form.field('metric')} options={METRICS} disabled={editing} />
        <div className="grid-2">
          <NumberField label="Target count" f={form.field('target')} min="1" max="1000" />
          <SelectField label="Difficulty" f={form.field('difficulty')} options={DIFFICULTIES} />
          <NumberField label="Coin reward" f={form.field('rewardCoins')} min="0" max="100000" />
          <NumberField label="XP reward" f={form.field('xpReward')} min="0" max="10000" />
          <TextField label="Starts on (optional)" f={form.field('startDate')} type="date" />
          <TextField label="Ends on (optional)" f={form.field('endDate')} type="date" />
        </div>
      </form>
    </Modal>
  );
}

/** Daily mission templates: create, edit, enable/disable, reorder and delete, with completion counts per template. */
export default function MissionTemplates() {
  const canEdit = useCan('settings.edit');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | template
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => rewardsAdminApi.missionTemplates()
    .then((r) => { setRows(r?.data || []); setError(''); })
    .catch((e) => setError(e?.message || 'Could not load missions'))
    .finally(() => setLoading(false)), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (t) => {
    try { await rewardsAdminApi.updateMissionTemplate(t.key, { active: !t.active }); toast.success(t.active ? 'Mission disabled' : 'Mission enabled'); load(); } catch (e) { toast.error(e.message); }
  };
  const move = async (idx, dir) => {
    const next = [...rows];
    const [it] = next.splice(idx, 1);
    next.splice(idx + dir, 0, it);
    setRows(next);
    try { await rewardsAdminApi.reorderMissionTemplates(next.map((r) => r.key)); } catch (e) { toast.error(e.message); load(); }
  };
  const remove = async () => {
    try { await rewardsAdminApi.deleteMissionTemplate(deleting.key); toast.success('Mission deleted'); setDeleting(null); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <Card title="Daily mission templates">
      <div className="row-between" style={{ marginBottom: 12 }}>
        <p className="muted" style={{ margin: 0 }}>Each player gets 3 active missions per day (reset at midnight Asia/Kolkata). Disabled or out-of-date missions are not handed out.</p>
        {canEdit && <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}><FontAwesomeIcon icon={faPlus} /> New mission</button>}
      </div>
      {error && <p className="field-error" role="alert">{error} <button type="button" className="btn btn-ghost btn-sm" onClick={load}>Retry</button></p>}
      <div className="table-wrap" style={{ overflowX: 'auto' }}>
        <table className="table" data-testid="mission-templates">
          <thead><tr><th>Mission</th><th>Counts</th><th>Target</th><th>Reward</th><th>Level</th><th>Dates</th><th>Completed</th><th>Active</th>{canEdit && <th><span className="sr-only">Actions</span></th>}</tr></thead>
          <tbody>
            {loading && <tr><td colSpan={9}><span className="skeleton line" /></td></tr>}
            {!loading && rows.length === 0 && !error && <tr><td colSpan={9} className="muted center">No missions yet. Create the first one.</td></tr>}
            {rows.map((t, i) => (
              <tr key={t.key} data-testid={`mission-row-${t.key}`}>
                <td><b>{t.title}</b><br /><small className="muted">{t.description}</small></td>
                <td>{metricLabel(t.metric)}</td>
                <td>{t.target}</td>
                <td>{t.rewardCoins} coins{t.xpReward ? <><br /><small className="muted">+{t.xpReward} XP</small></> : null}</td>
                <td><Badge tone={TONE[t.difficulty] || 'neutral'} value={t.difficulty || 'EASY'} /></td>
                <td>{t.startDate || t.endDate ? `${t.startDate || '...'} to ${t.endDate || '...'}` : 'Always'}</td>
                <td title={`${t.assigned || 0} assigned, ${t.claimed || 0} claimed`}><b>{t.completed || 0}</b> <small className="muted">of {t.assigned || 0}</small></td>
                <td>{t.active ? 'Yes' : 'No'}</td>
                {canEdit && (
                  <td className="row-actions">
                    <button type="button" className="icon-btn" aria-label={`Move ${t.title} up`} disabled={i === 0} onClick={() => move(i, -1)}><FontAwesomeIcon icon={faArrowUp} /></button>
                    <button type="button" className="icon-btn" aria-label={`Move ${t.title} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><FontAwesomeIcon icon={faArrowDown} /></button>
                    <Dropdown label={`Actions for ${t.title}`} trigger={({ toggle: tg }) => (
                      <button type="button" className="icon-btn" aria-label={`Actions for ${t.title}`} aria-haspopup="menu" onClick={tg}><FontAwesomeIcon icon={faEllipsisVertical} /></button>
                    )}>
                      <MenuItem icon={faPen} onClick={() => setEditing(t)}>Edit</MenuItem>
                      <MenuItem icon={faPowerOff} onClick={() => toggle(t)}>{t.active ? 'Disable' : 'Enable'}</MenuItem>
                      <MenuItem icon={faTrash} danger onClick={() => setDeleting(t)}>Delete</MenuItem>
                    </Dropdown>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TemplateForm open={Boolean(editing)} template={editing && editing !== 'new' ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      <ConfirmationDialog open={Boolean(deleting)} danger title="Delete mission?" confirmLabel="Delete" onCancel={() => setDeleting(null)} onConfirm={remove}
        message={deleting ? `"${deleting.title}" will no longer be handed out. Missions players already have today stay. This is recorded in the audit log.` : ''} />
    </Card>
  );
}
