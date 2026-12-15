import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBan, faCheck, faKey, faMinus, faPen, faPlus, faRotateLeft,
} from '@fortawesome/free-solid-svg-icons';
import staffApi from '../api/staffApi';
import useFormValidation from '../hooks/useFormValidation';
import { PasswordField, SelectField, TextField } from '../components/form/Fields';
import { useCan } from '../components/Can';
import {
  Badge, Card, ConfirmationDialog, DataTable, Modal, PageHeader, Tabs,
} from '../components/ui';
import {
  email as emailRule, maxLen, minLen, required,
} from '../utils/validators';
import { fmtDate } from '../utils/helpers';

export const LEVELS = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MODERATOR', label: 'Moderator' },
  { value: 'SUPPORT', label: 'Support' },
];
const LEVEL_TEXT = {
  ADMIN: 'Full access: settings, money, staff and everything below.',
  MODERATOR: 'Players, rooms, live games, reports, block / unblock, audit log (read) and broadcast history (read).',
  SUPPORT: 'Help desk: read players, wallets and history. No money, settings or blocking.',
};
const roleTone = { SUPER_ADMIN: 'primary', ADMIN: 'primary', MODERATOR: 'warning', SUPPORT: 'success' };

export const STRONG_PW = 'Use 10+ characters with an uppercase letter, a lowercase letter, a number and a symbol';
export const strongPassword = () => (v) => (v && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{10,100}$/.test(String(v)) ? STRONG_PW : '');

const CREATE_SCHEMA = {
  name: [required('Enter the full name'), minLen(2), maxLen(80)],
  email: [required('Enter an email address'), emailRule(), maxLen(160)],
  password: [required('Set a password'), strongPassword()],
  roleKey: [required('Pick a level')],
};
const EDIT_SCHEMA = { name: [required('Enter the full name'), minLen(2), maxLen(80)], roleKey: [required('Pick a level')] };
const RESET_SCHEMA = { password: [required('Enter the new password'), strongPassword()] };

function StaffModal({ open, member, onClose, onSaved }) {
  const editing = Boolean(member);
  const form = useFormValidation({
    initial: { name: '', email: '', password: '', roleKey: 'SUPPORT' },
    schema: editing ? EDIT_SCHEMA : CREATE_SCHEMA,
    onSubmit: async (v) => {
      if (editing) {
        const body = { name: v.name };
        if (!member.isSelf && v.roleKey !== member.roleKey) body.roleKey = v.roleKey;
        await staffApi.update(member.id, body);
        toast.success('Staff member updated');
      } else {
        await staffApi.create({ name: v.name, email: v.email, password: v.password, roleKey: v.roleKey });
        toast.success('Staff member created');
      }
      onSaved();
    },
  });
  const { reset } = form;
  useEffect(() => {
    if (open) reset(member ? { name: member.name, email: member.email, password: '', roleKey: member.roleKey } : { name: '', email: '', password: '', roleKey: 'SUPPORT' });
  }, [open, member]); // eslint-disable-line react-hooks/exhaustive-deps
  const owner = member?.roleKey === 'SUPER_ADMIN';
  return (
    <Modal open={open} title={editing ? `Edit ${member.name}` : 'Add staff member'} onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="staff-form" className="btn btn-primary" disabled={form.submitting}>{editing ? 'Save' : 'Create account'}</button>
        </>
      )}>
      <form id="staff-form" className="form" onSubmit={form.handleSubmit} noValidate aria-label="Staff form">
        <TextField label="Full name" f={form.field('name')} maxLength={80} autoComplete="off" />
        <TextField label="Email" f={form.field('email')} type="email" maxLength={160} disabled={editing} autoComplete="off" />
        {!editing && <PasswordField label="Password" f={form.field('password')} hint={STRONG_PW} autoComplete="new-password" />}
        {owner ? (
          <p className="muted">This is the owner account (Super Admin). Its level cannot be changed.</p>
        ) : (
          <SelectField label="Level" f={form.field('roleKey')} options={LEVELS} disabled={Boolean(member?.isSelf)} />
        )}
        {member?.isSelf && <p className="muted">You cannot change your own level.</p>}
        {!owner && <p className="muted">{LEVEL_TEXT[form.values.roleKey]}</p>}
      </form>
    </Modal>
  );
}

function ResetModal({ member, onClose }) {
  const form = useFormValidation({
    initial: { password: '' }, schema: RESET_SCHEMA,
    onSubmit: async (v) => { await staffApi.resetPassword(member.id, v.password); toast.success('Password reset. Their sessions were signed out.'); onClose(); },
  });
  const { reset } = form;
  useEffect(() => { reset({ password: '' }); }, [member]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open={Boolean(member)} title={member ? `Reset password for ${member.name}` : ''} onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="reset-form" className="btn btn-primary" disabled={form.submitting}>Reset password</button>
        </>
      )}>
      <form id="reset-form" className="form" onSubmit={form.handleSubmit} noValidate aria-label="Reset password form">
        <PasswordField label="New password" f={form.field('password')} hint={STRONG_PW} autoComplete="new-password" />
      </form>
    </Modal>
  );
}

/** Role x permission grid with ticks (read only; roles are edited under Roles & Permissions). */
export function PermissionMatrix({ matrix, loading, error }) {
  const groups = useMemo(() => {
    const g = {};
    (matrix?.permissions || []).forEach((p) => { (g[p.group] ||= []).push(p); });
    return Object.entries(g);
  }, [matrix]);
  if (loading) return <Card><span className="skeleton line" /></Card>;
  if (error) return <Card><p className="field-error" role="alert">{error}</p></Card>;
  const roles = matrix?.roles || [];
  return (
    <Card title="Who can do what">
      <div className="table-wrap" style={{ overflowX: 'auto' }}>
        <table className="table perm-matrix" data-testid="permission-matrix">
          <thead>
            <tr><th scope="col">Permission</th>{roles.map((r) => <th key={r.key} scope="col" className="center">{r.name}</th>)}</tr>
          </thead>
          <tbody>
            {groups.map(([group, perms]) => (
              <Fragment key={group}>
                <tr className="matrix-group"><th colSpan={roles.length + 1} scope="colgroup">{group}</th></tr>
                {perms.map((p) => (
                  <tr key={p.key} data-testid={`perm-${p.key}`}>
                    <th scope="row"><code>{p.key}</code><br /><small className="muted">{p.description}</small></th>
                    {roles.map((r) => {
                      const on = r.permissions.includes(p.key);
                      return (
                        <td key={r.key} className="center" data-testid={`cell-${r.key}-${p.key}`} aria-label={`${r.name}: ${on ? 'allowed' : 'not allowed'}`}>
                          {on ? <FontAwesomeIcon icon={faCheck} className="tick-yes" /> : <FontAwesomeIcon icon={faMinus} className="tick-no" />}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Staff accounts with three levels (Admin, Moderator, Support) and a permission matrix. */
export default function Staff() {
  const canManage = useCan('staff.manage');
  const me = useSelector((s) => s.adminAuth.admin);
  const [tab, setTab] = useState('staff');
  const [rows, setRows] = useState([]);
  const [matrix, setMatrix] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | 'new' | member
  const [resetFor, setResetFor] = useState(null);
  const [confirm, setConfirm] = useState(null); // { member, action }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    return Promise.all([staffApi.list(), staffApi.matrix()])
      .then(([l, m]) => { setRows(l?.data || []); setMatrix(m?.data || null); setError(''); })
      .catch((e) => setError(e?.message || 'Could not load staff'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const list = rows.map((r) => ({ ...r, isSelf: r.isSelf || r.id === me?.id }));
  const run = async () => {
    setBusy(true);
    try {
      if (confirm.action === 'deactivate') await staffApi.deactivate(confirm.member.id); else await staffApi.activate(confirm.member.id);
      toast.success(confirm.action === 'deactivate' ? 'Account deactivated and signed out' : 'Account reactivated');
      setConfirm(null);
      load();
    } catch (e) { toast.error(e.message); setConfirm(null); } finally { setBusy(false); }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (r) => <><b>{r.name}</b>{r.isSelf && <small className="muted"> (you)</small>}<br /><small className="muted">{r.email}</small></> },
    { key: 'roleName', label: 'Level', render: (r) => <Badge value={r.roleName || r.roleKey} tone={roleTone[r.roleKey] || 'neutral'} /> },
    { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
    { key: 'lastLoginAt', label: 'Last login', render: (r) => (r.lastLoginAt ? fmtDate(r.lastLoginAt) : 'Never') },
    { key: 'createdAt', label: 'Added', render: (r) => fmtDate(r.createdAt) },
  ];
  const rowActions = canManage ? (r) => [
    { label: 'Edit', icon: faPen, onClick: () => setModal(r) },
    { label: 'Reset password', icon: faKey, onClick: () => setResetFor(r) },
    { label: 'Deactivate', icon: faBan, danger: true, hidden: r.isSelf || r.status !== 'ACTIVE', onClick: () => setConfirm({ member: r, action: 'deactivate' }) },
    { label: 'Reactivate', icon: faRotateLeft, hidden: r.status === 'ACTIVE', onClick: () => setConfirm({ member: r, action: 'activate' }) },
  ] : undefined;

  return (
    <>
      <PageHeader title="Staff" subtitle="Admin, Moderator and Support accounts"
        actions={canManage && <button type="button" className="btn btn-primary" onClick={() => setModal('new')}><FontAwesomeIcon icon={faPlus} /> Add staff</button>} />
      <Tabs tabs={[{ key: 'staff', label: 'Staff' }, { key: 'matrix', label: 'Permission matrix' }]} value={tab} onChange={setTab} />
      {tab === 'staff' ? (
        <Card>
          <DataTable columns={columns} rows={list} loading={loading} error={error} onRetry={load} empty="No staff accounts yet" rowActions={rowActions} />
        </Card>
      ) : <PermissionMatrix matrix={matrix} loading={loading} error={error} />}
      <StaffModal open={Boolean(modal)} member={modal && modal !== 'new' ? modal : null} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
      <ResetModal member={resetFor} onClose={() => setResetFor(null)} />
      <ConfirmationDialog open={Boolean(confirm)} busy={busy} danger={confirm?.action === 'deactivate'} onCancel={() => setConfirm(null)} onConfirm={run}
        title={confirm?.action === 'deactivate' ? 'Deactivate this account?' : 'Reactivate this account?'}
        confirmLabel={confirm?.action === 'deactivate' ? 'Deactivate' : 'Reactivate'}
        message={confirm ? (confirm.action === 'deactivate' ? `${confirm.member.name} will be signed out and cannot log in until reactivated. The last active Admin cannot be deactivated.` : `${confirm.member.name} will be able to log in again.`) : ''} />
    </>
  );
}
