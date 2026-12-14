import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import Can, { useCan } from './Can';
import RobotAvatar from './RobotAvatar';
import { Badge, Card } from './ui';
import {
  createRobotProfile, deleteRobotProfile, fetchRobotAvatars, updateRobotProfile, validateRobotName, NAME_MAX,
} from '../features/robot/robotSlice';

const DIFFS = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];
const COLS = 4;

/** Modal grid of robot avatars. Arrow keys move, Enter/Space select, Escape closes. */
export function AvatarPicker({ open, title = 'Choose avatar', avatars, value, onSelect, onClose }) {
  const [focus, setFocus] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (!open) return;
    const i = Math.max(0, avatars.indexOf(value));
    setFocus(i);
    const t = setTimeout(() => refs.current[i]?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  const move = (i) => {
    const n = (i + avatars.length) % avatars.length;
    setFocus(n);
    refs.current[n]?.focus();
  };
  const onKey = (e) => {
    const map = { ArrowRight: focus + 1, ArrowLeft: focus - 1, ArrowDown: focus + COLS, ArrowUp: focus - COLS, Home: 0, End: avatars.length - 1 };
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
    if (e.key in map) { e.preventDefault(); move(map[e.key]); }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <h3>{title}</h3>
        <div role="radiogroup" aria-label="Robot avatars" className="avatar-grid">
          {avatars.map((a, i) => (
            <button
              key={a}
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={a === value}
              aria-label={a}
              tabIndex={i === focus ? 0 : -1}
              className={`avatar-option${a === value ? ' selected' : ''}`}
              onClick={() => onSelect(a)}
            >
              <RobotAvatar avatar={a} size={56} />
            </button>
          ))}
        </div>
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

function ProfileRow({ profile, profiles, avatars, canEdit }) {
  const dispatch = useDispatch();
  const [draft, setDraft] = useState({ name: profile.name, avatar: profile.avatar, difficulty: profile.difficulty, enabled: profile.enabled });
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setDraft({ name: profile.name, avatar: profile.avatar, difficulty: profile.difficulty, enabled: profile.enabled });
  }, [profile]);
  const error = validateRobotName(draft.name, profiles, profile.id);
  const patch = {};
  if (draft.name.trim() !== profile.name) patch.name = draft.name.trim();
  if (draft.avatar !== profile.avatar) patch.avatar = draft.avatar;
  if (draft.difficulty !== profile.difficulty) patch.difficulty = draft.difficulty;
  if (draft.enabled !== profile.enabled) patch.enabled = draft.enabled;
  const dirty = Object.keys(patch).length > 0;

  const save = async () => {
    if (error || !dirty) return;
    setBusy(true);
    const r = await dispatch(updateRobotProfile({ id: profile.id, patch }));
    setBusy(false);
    if (updateRobotProfile.fulfilled.match(r)) toast.success(`Saved ${r.payload?.name || draft.name}`);
  };
  const remove = async () => {
    setBusy(true);
    const r = await dispatch(deleteRobotProfile(profile.id));
    setBusy(false);
    if (deleteRobotProfile.fulfilled.match(r)) toast.success(r.payload?.deleted ? `Deleted ${profile.name}` : `${profile.name} is in use, so it was disabled`);
  };

  return (
    <tr data-testid={`robot-row-${profile.id}`}>
      <td data-label="Avatar">
        {canEdit ? (
          <button type="button" className="avatar-btn" aria-label={`Change avatar for ${profile.name}`} onClick={() => setPicker(true)}>
            <RobotAvatar avatar={draft.avatar} size={40} />
          </button>
        ) : <RobotAvatar avatar={draft.avatar} size={40} />}
        <AvatarPicker
          open={picker}
          title={`Avatar for ${profile.name}`}
          avatars={avatars}
          value={draft.avatar}
          onSelect={(a) => { setDraft({ ...draft, avatar: a }); setPicker(false); }}
          onClose={() => setPicker(false)}
        />
      </td>
      <td data-label="Name">
        {canEdit ? (
          <>
            <input
              aria-label={`Name for ${profile.name}`}
              aria-invalid={Boolean(error)}
              maxLength={NAME_MAX + 8}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') save(); }}
            />
            {error && <div className="field-error" role="alert">{error}</div>}
          </>
        ) : profile.name}
      </td>
      <td data-label="Difficulty">
        {canEdit ? (
          <select aria-label={`Difficulty for ${profile.name}`} value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value })}>
            {DIFFS.map((d) => <option key={d}>{d}</option>)}
          </select>
        ) : profile.difficulty}
      </td>
      <td data-label="Status">
        {canEdit ? (
          <label className="check">
            <input type="checkbox" aria-label={`Enabled for ${profile.name}`} checked={Boolean(draft.enabled)} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
            {draft.enabled ? 'Enabled' : 'Disabled'}
          </label>
        ) : <Badge value={profile.enabled ? 'ACTIVE' : 'INACTIVE'} />}
      </td>
      <Can permission="robots.manage">
        <td className="row-actions" data-label="Actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || Boolean(error) || busy} onClick={save} aria-label={`Save ${profile.name}`}>Save</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={remove} aria-label={`Delete ${profile.name}`}>Delete</button>
        </td>
      </Can>
    </tr>
  );
}

export default function RobotProfiles() {
  const dispatch = useDispatch();
  const { profiles, avatars } = useSelector((s) => s.robot);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    dispatch(fetchRobotAvatars());
  }, [dispatch]);
  const addError = name ? validateRobotName(name, profiles) : null;
  const add = async (e) => {
    e.preventDefault();
    if (!name || addError) return;
    setAdding(true);
    const r = await dispatch(createRobotProfile({ name: name.trim() }));
    setAdding(false);
    if (createRobotProfile.fulfilled.match(r)) { toast.success(`Added ${r.payload?.name || name.trim()}`); setName(''); }
  };
  return (
    <Card title="Robot profiles">
      <CanEditTable profiles={profiles} avatars={avatars} />
      <Can permission="robots.manage">
        <form className="form add-robot" onSubmit={add} aria-label="Add robot">
          <label>New robot name
            <input value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(addError)} placeholder="e.g. Bot Nova" />
          </label>
          <button className="btn btn-primary" disabled={!name || Boolean(addError) || adding}>Add robot</button>
          {addError && <div className="field-error" role="alert">{addError}</div>}
        </form>
      </Can>
    </Card>
  );
}

function CanEditTable({ profiles, avatars }) {
  const canEdit = useCan('robots.manage');
  return (
    <div className="table-wrap"><table className="table robot-table stack">
      <thead>
        <tr><th>Avatar</th><th>Name</th><th>Difficulty</th><th>Status</th>{canEdit && <th>Actions</th>}</tr>
      </thead>
      <tbody>
        {profiles.length === 0 && <tr><td colSpan={5} className="muted center">No robot profiles</td></tr>}
        {profiles.map((p) => <ProfileRow key={p.id || p.name} profile={p} profiles={profiles} avatars={avatars} canEdit={canEdit} />)}
      </tbody>
    </table></div>
  );
}
