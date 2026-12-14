import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrophy, faGamepad, faMedal, faCoins, faPen, faStar } from '@fortawesome/free-solid-svg-icons';
import { fetchAchievements, saveAchievement } from '../features/rewards/rewardsAdminSlice';
import {
  Card, EmptyState, Field, LoadingSkeleton, Modal, PageHeader, StatusBadge, Toggle,
} from '../components/ui';

const FIELDS = ['title', 'description', 'rewardCoins', 'rewardXp', 'active'];
const pick = (i) => Object.fromEntries(FIELDS.map((k) => [k, i[k]]));
const iconFor = (c) => (/WIN/i.test(c || '') ? faTrophy : /GAME|PLAY/i.test(c || '') ? faGamepad : faMedal);

function EditModal({ item, saving, onClose, onSave }) {
  const [form, setForm] = useState(pick(item));
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!String(form.title || '').trim()) return setError('Title is required');
    if (!(form.rewardCoins >= 0) || !(form.rewardXp >= 0)) return setError('Rewards must be zero or more');
    setError('');
    return onSave(item.key, form);
  };
  return (
    <Modal open title={`Edit ${item.key}`} onClose={onClose}>
      <form className="form" onSubmit={submit} aria-label="Achievement form">
        <Field label="Title"><input value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Description"><input value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="form-grid">
          <Field label="Reward coins"><input type="number" min="0" value={form.rewardCoins} onChange={(e) => setForm({ ...form, rewardCoins: Number(e.target.value) })} /></Field>
          <Field label="Reward XP"><input type="number" min="0" value={form.rewardXp} onChange={(e) => setForm({ ...form, rewardXp: Number(e.target.value) })} /></Field>
        </div>
        <Toggle label="Active" checked={form.active} onChange={(active) => setForm({ ...form, active })} />
        <p className="muted">Category <b>{item.category}</b> and target <b>{item.target}</b> are fixed in the game server.</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

function Row({ item, saving, onSave, onEdit }) {
  const [form, setForm] = useState(pick(item));
  useEffect(() => setForm(pick(item)), [item]);
  const dirty = FIELDS.some((k) => form[k] !== item[k]);
  return (
    <tr data-testid={`ach-row-${item.key}`}>
      <td data-label="Achievement">
        <div className="cell-user">
          <span className="avatar sm"><FontAwesomeIcon icon={iconFor(item.category)} /></span>
          <div><strong>{item.title}</strong><small>{item.description}</small></div>
        </div>
      </td>
      <td data-label="Condition"><code>{item.key}</code><br /><small className="muted">{item.category} / target {item.target}</small></td>
      <td data-label="Coins"><input type="number" min="0" aria-label={`${item.key} coins`} value={form.rewardCoins} onChange={(e) => setForm({ ...form, rewardCoins: Number(e.target.value) })} style={{ width: 96 }} /></td>
      <td data-label="XP"><input type="number" min="0" aria-label={`${item.key} xp`} value={form.rewardXp} onChange={(e) => setForm({ ...form, rewardXp: Number(e.target.value) })} style={{ width: 96 }} /></td>
      <td data-label="Active"><label className="check"><input type="checkbox" aria-label={`${item.key} active`} checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /></label></td>
      <td data-label="Actions" className="row-actions">
        <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || saving} onClick={() => onSave(item.key, form)}>Save</button>
        <button type="button" className="icon-btn" aria-label={`Edit ${item.key}`} onClick={() => onEdit(item)}><FontAwesomeIcon icon={faPen} /></button>
      </td>
    </tr>
  );
}

/** Achievements management (route gated by settings.edit). The server exposes list + update only, so entries cannot be created or deleted here. */
export default function Achievements() {
  const dispatch = useDispatch();
  const { achievements, achStatus, saving } = useSelector((s) => s.rewards);
  const [editing, setEditing] = useState(null);
  useEffect(() => { dispatch(fetchAchievements()); }, [dispatch]);
  const save = async (key, patch) => {
    const r = await dispatch(saveAchievement({ key, patch }));
    if (saveAchievement.fulfilled.match(r)) {
      toast.success('Achievement saved');
      setEditing(null);
    }
  };
  const totalCoins = achievements.reduce((n, a) => n + (a.rewardCoins || 0), 0);
  return (
    <>
      <PageHeader title="Achievements" subtitle="Titles, rewards and availability. Progress rules are fixed in the game server."
        actions={<><StatusBadge value={`${achievements.length} achievements`} tone="primary" /><StatusBadge value={`${totalCoins} coins in rewards`} tone="warning" /></>} />
      {achStatus === 'loading' && !achievements.length ? <Card><LoadingSkeleton lines={6} /></Card> : (
        <Card title={`${achievements.length} achievements`}>
          {achievements.length === 0 ? (
            <EmptyState icon={faStar} title="No achievements" message="The server returned no achievements." />
          ) : (
            <div className="table-wrap">
              <table className="table stack">
                <thead><tr><th><FontAwesomeIcon icon={faTrophy} /> Achievement</th><th>Condition</th><th><FontAwesomeIcon icon={faCoins} /> Coins</th><th>XP</th><th>Active</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>{achievements.map((a) => <Row key={a.key} item={a} saving={saving === a.key} onSave={save} onEdit={setEditing} />)}</tbody>
              </table>
            </div>
          )}
        </Card>
      )}
      {editing && <EditModal item={editing} saving={saving === editing.key} onClose={() => setEditing(null)} onSave={save} />}
    </>
  );
}
