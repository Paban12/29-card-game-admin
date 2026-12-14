import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faPen, faLock } from '@fortawesome/free-solid-svg-icons';
import { createRole, fetchRoles, updateRole } from '../features/permissions/permissionsSlice';
import Can from '../components/Can';
import {
  Card, EmptyState, Field, LoadingSkeleton, Modal, PageHeader, StatusBadge, Toggle,
} from '../components/ui';
import { ALL_PERMISSIONS } from '../utils/helpers';

const permKey = (p) => (typeof p === 'string' ? p : p.key || p.name);
const roleId = (r) => r.id || r.name;
const isLocked = (r) => (r.key || r.name) === 'SUPER_ADMIN';

/** Create / edit a role: name, description and permission toggles. */
function RoleModal({ role, allPerms, saving, onClose, onSubmit }) {
  const editing = Boolean(role);
  const [name, setName] = useState(role?.name || '');
  const [description, setDescription] = useState(role?.description || '');
  const [perms, setPerms] = useState((role?.permissions || []).map(permKey));
  const [error, setError] = useState('');
  const toggle = (p, on) => setPerms((cur) => (on ? [...cur, p] : cur.filter((x) => x !== p)));
  const submit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Role name must be at least 2 characters');
    setError('');
    return onSubmit({ name: name.trim(), description: description.trim(), permissions: perms });
  };
  return (
    <Modal open size="lg" title={editing ? `Edit role ${role.name}` : 'Create role'} onClose={onClose}>
      <form className="form" onSubmit={submit} aria-label="Role form">
        <Field label="Role name" error={error}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-invalid={Boolean(error)} />
        </Field>
        <Field label="Description"><input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} /></Field>
        <h4>Permissions</h4>
        <div className="perm-grid">
          {allPerms.map((p) => <Toggle key={p} label={p} checked={perms.includes(p)} onChange={(on) => toggle(p, on)} />)}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save role' : 'Create role'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Roles() {
  const dispatch = useDispatch();
  const { roles, permissions, status, saving } = useSelector((s) => s.permissions);
  const [drafts, setDrafts] = useState({});
  const [modal, setModal] = useState(null); // null | 'create' | role

  useEffect(() => {
    dispatch(fetchRoles());
  }, [dispatch]);

  const allPerms = permissions.length ? permissions.map(permKey) : ALL_PERMISSIONS;
  const current = (r) => drafts[roleId(r)] ?? (r.permissions || []).map(permKey);

  const toggle = (r, p) => {
    const cur = current(r);
    setDrafts({ ...drafts, [roleId(r)]: cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p] });
  };

  const save = async (r) => {
    const res = await dispatch(updateRole({ id: roleId(r), data: { permissions: current(r) } }));
    if (updateRole.fulfilled.match(res)) {
      toast.success(`${r.name} updated`);
      setDrafts(({ [roleId(r)]: _drop, ...rest }) => rest);
    }
  };

  const submitModal = async (data) => {
    if (modal === 'create') {
      const res = await dispatch(createRole({ key: data.name.toUpperCase().replace(/\s+/g, '_'), ...data }));
      if (createRole.fulfilled.match(res)) { toast.success('Role created'); setModal(null); }
    } else {
      const res = await dispatch(updateRole({ id: roleId(modal), data }));
      if (updateRole.fulfilled.match(res)) { toast.success(`${data.name} updated`); setModal(null); }
    }
  };

  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="Toggle what each role can do, then save the role column"
        actions={(
          <Can permission="roles.manage">
            <button type="button" className="btn btn-primary" onClick={() => setModal('create')}><FontAwesomeIcon icon={faPlus} /> Create role</button>
          </Can>
        )} />
      {status === 'loading' && !roles.length ? <Card><LoadingSkeleton lines={8} /></Card> : roles.length === 0 ? (
        <Card><EmptyState title="No roles" message="Roles returned by the server will be listed here." /></Card>
      ) : (
        <Card title="Permission matrix">
          <div className="table-wrap">
            <table className="table matrix" aria-label="Permission matrix">
              <thead>
                <tr>
                  <th>Permission</th>
                  {roles.map((r) => (
                    <th key={roleId(r)}>
                      <div>{r.name} {isLocked(r) && <FontAwesomeIcon icon={faLock} title="Always has every permission" />}</div>
                      {!isLocked(r) && (
                        <Can permission="roles.manage">
                          <span className="card-actions" style={{ marginTop: 4 }}>
                            <button type="button" className="btn btn-primary btn-sm" disabled={saving || !drafts[roleId(r)]} onClick={() => save(r)} aria-label={`Save ${r.name}`}>Save</button>
                            <button type="button" className="icon-btn" aria-label={`Edit ${r.name}`} onClick={() => setModal(r)}><FontAwesomeIcon icon={faPen} /></button>
                          </span>
                        </Can>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allPerms.map((p) => (
                  <tr key={p}>
                    <td><code>{p}</code></td>
                    {roles.map((r) => (
                      <td key={roleId(r)} className="perm-cell">
                        <label className="check">
                          <input type="checkbox" aria-label={`${r.name} ${p}`} disabled={isLocked(r)} checked={isLocked(r) || current(r).includes(p)} onChange={() => toggle(r, p)} />
                        </label>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 12 }}>
            {roles.map((r) => <span key={roleId(r)}><StatusBadge value={r.name} tone={r.isSystem ? 'primary' : 'info'} />{' '}</span>)}
          </p>
        </Card>
      )}
      {modal && (
        <RoleModal role={modal === 'create' ? null : modal} allPerms={allPerms} saving={saving} onClose={() => setModal(null)} onSubmit={submitModal} />
      )}
    </>
  );
}
