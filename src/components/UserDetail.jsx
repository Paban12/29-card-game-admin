import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { fetchUserById, fetchUserSub, updateUser, userAction } from '../features/users/usersSlice';
import Can from './Can';
import UserWallet from './UserWallet';
import { Avatar, Badge, ConfirmationDialog, KeyValues, LoadingSkeleton, MiniTable, Tabs } from './ui';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'stats', label: 'Stats' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'games', label: 'Game history' },
  { key: 'logins', label: 'Login history' },
  { key: 'activity', label: 'Activity logs' },
  { key: 'devices', label: 'Devices' },
];

const ACTIONS = {
  activate: { label: 'Activate', show: (s) => s === 'INACTIVE' },
  deactivate: { label: 'Deactivate', show: (s) => s === 'ACTIVE', danger: true },
  block: { label: 'Block', show: (s) => s !== 'BLOCKED', danger: true },
  unblock: { label: 'Unblock', show: (s) => s === 'BLOCKED' },
};

export default function UserDetail({ id }) {
  const dispatch = useDispatch();
  const { selected: user, selectedStatus, sub, subStatus, saving } = useSelector((s) => s.users);
  const [tab, setTab] = useState('profile');
  const [form, setForm] = useState({});
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    setTab('profile');
    dispatch(fetchUserById(id));
  }, [id, dispatch]);

  useEffect(() => {
    if (user) setForm({ displayName: user.displayName || '', email: user.email || '', mobile: user.mobile || '' });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (['games', 'logins', 'activity', 'devices'].includes(tab)) dispatch(fetchUserSub({ id, kind: tab }));
  }, [tab, id, dispatch]);

  if (selectedStatus === 'loading' && !user) return <LoadingSkeleton lines={6} />;
  if (!user) return <p className="muted">User not found</p>;

  const save = async (e) => {
    e.preventDefault();
    const r = await dispatch(updateUser({ id, data: form }));
    if (updateUser.fulfilled.match(r)) toast.success('User updated');
  };

  const runAction = async (reason) => {
    const { action } = confirm;
    const r = await dispatch(userAction({ id, action, body: { reason } }));
    setConfirm(null);
    if (userAction.fulfilled.match(r)) toast.success(`User ${action}d`);
  };

  return (
    <div>
      <div className="user-head">
        <Avatar name={user.username} size="lg" online={Boolean(user.online)} />
        <div>
          <h2>{user.username}</h2>
          <Badge value={user.status} />
        </div>
      </div>
      <Can permission={['users.block', 'users.edit']}>
        <div className="btn-row">
          {Object.entries(ACTIONS).filter(([, a]) => a.show(user.status)).map(([action, a]) => (
            <Can key={action} permission={action === 'activate' || action === 'deactivate' ? 'users.edit' : 'users.block'}>
              <button className={`btn btn-sm ${a.danger ? 'btn-danger-outline' : 'btn-outline'}`} onClick={() => setConfirm({ action, ...a })}>
                {a.label}
              </button>
            </Can>
          ))}
        </div>
      </Can>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'profile' && (
        <>
          <KeyValues data={user} keys={['id', 'username', 'email', 'mobile', 'displayName', 'status', 'online', 'blockedReason', 'createdAt', 'lastLoginAt']} />
          <Can permission="users.edit">
            <form className="form" onSubmit={save}>
              <h4>Edit profile</h4>
              <label>Display name<input value={form.displayName || ''} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></label>
              <label>Email<input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label>Mobile<input value={form.mobile || ''} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></label>
              <button className="btn btn-primary" disabled={saving}>Save changes</button>
            </form>
          </Can>
        </>
      )}
      {tab === 'wallet' && <UserWallet id={id} />}
      {tab === 'stats' && <KeyValues data={user.stats || user} keys={user.stats ? undefined : ['level', 'gamesPlayed', 'gamesWon', 'gamesLost', 'totalPoints']} />}
      {['games', 'logins', 'activity', 'devices'].includes(tab) &&
        (subStatus === 'loading' ? <LoadingSkeleton lines={4} /> : <MiniTable rows={sub[tab]} />)}
      <ConfirmationDialog
        open={Boolean(confirm)} danger={confirm?.danger} withReason busy={saving}
        title={`${confirm?.label || ''} user`} confirmLabel={confirm?.label}
        message={`Are you sure you want to ${confirm?.action} ${user.username}? This is recorded in the audit log.`}
        onConfirm={runAction} onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
