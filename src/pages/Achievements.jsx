import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import useFormValidation from '../hooks/useFormValidation';
import { NumberField, TextField } from '../components/form/Fields';
import { integer, max, maxLen, min, minLen, required } from '../utils/validators';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrophy, faGamepad, faMedal, faCoins, faPen, faStar } from '@fortawesome/free-solid-svg-icons';
import { fetchAchievements, saveAchievement } from '../features/rewards/rewardsAdminSlice';
import {
  Card, EmptyState, Field, LoadingSkeleton, Modal, PageHeader, StatusBadge, Toggle,
} from '../components/ui';

const FIELDS = ['title', 'description', 'rewardCoins', 'rewardXp', 'active'];
const pick = (i) => Object.fromEntries(FIELDS.map((k) => [k, i[k]]));
const iconFor = (c) => (/WIN/i.test(c || '') ? faTrophy : /GAME|PLAY/i.test(c || '') ? faGamepad : faMedal);

const REWARD = [required('Enter a number (0 or more)'), integer(), min(0, 'Cannot be negative'), max(1000000, 'At most 1,000,000')];
const ACH_SCHEMA = { title: [required('Title is required'), minLen(2), maxLen(80)], description: [maxLen(255), minLen(2)], rewardCoins: REWARD, rewardXp: REWARD };

function EditModal({ item, saving, onClose, onSave }) {
  const [active, setActive] = useState(Boolean(item.active));
  const form = useFormValidation({
    initial: { title: item.title || '', description: item.description || '', rewardCoins: String(item.rewardCoins ?? 0), rewardXp: String(item.rewardXp ?? 0) },
    schema: ACH_SCHEMA, successMessage: 'Achievement saved',
    onSubmit: (v) => onSave(item.key, { title: v.title, description: v.description, rewardCoins: Number(v.rewardCoins), rewardXp: Number(v.rewardXp), active }, false),
  });
  return (
    <Modal open title={`Edit ${item.key}`} onClose={onClose}>
      <form className="form" onSubmit={form.handleSubmit} noValidate aria-label="Achievement form">
        <TextField label="Title" f={form.field('title')} maxLength={80} />
        <TextField label="Description" f={form.field('description')} maxLength={255} />
        <div className="form-grid">
          <NumberField label="Reward coins" f={form.field('rewardCoins')} min="0" max="1000000" />
          <NumberField label="Reward XP" f={form.field('rewardXp')} min="0" max="1000000" />
        </div>
        <Toggle label="Active" checked={active} onChange={setActive} />
        <p className="muted">Category <b>{item.category}</b> and target <b>{item.target}</b> are fixed in the game server.</p>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving || form.submitting}>{saving ? 'Saving...' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
function Row({ item, saving, onSave, onEdit }) {
  const [form, setForm] = useState(pick(item));
  useEffect(() => setForm(pick(item)), [item]);
  const dirty = FIELDS.some((k) => form[k] !== item[k]);
  const badNum = (n) => !Number.isInteger(n) || n < 0 || n > 1000000;
  const invalid = badNum(form.rewardCoins) || badNum(form.rewardXp);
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
        <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || saving || invalid} title={invalid ? 'Rewards must be whole numbers from 0 to 1,000,000' : undefined} onClick={() => onSave(item.key, form)}>Save</button>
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
  const save = async (key, patch, announce = true) => {
    const r = await dispatch(saveAchievement({ key, patch }));
    if (saveAchievement.fulfilled.match(r)) {
      if (announce) toast.success('Achievement saved');
      setEditing(null);
    }
    return r;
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
