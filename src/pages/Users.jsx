import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { faEye, faUpRightFromSquare, faBan, faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import { clearSelected, fetchUsers, userAction } from '../features/users/usersSlice';
import { useCan } from '../components/Can';
import UserDetail from '../components/UserDetail';
import {
  Avatar, Card, ConfirmationDialog, DataTable, Drawer, FilterDropdown, PageHeader, SearchBar, StatusBadge,
} from '../components/ui';
import { fmtDate } from '../utils/helpers';

export function UserDetailPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title="User details" />
      <Card><UserDetail id={id} /></Card>
    </>
  );
}

export default function Users() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { items, meta, status, error, saving } = useSelector((s) => s.users);
  const canBlock = useCan('users.block');
  const [q, setQ] = useState({ search: params.get('search') || '', status: '', sort: '-createdAt', page: 1, limit: 10 });
  const [drawerId, setDrawerId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  // The header's global search opens /users?search=...
  const urlSearch = params.get('search') || '';
  useEffect(() => {
    setQ((p) => (p.search === urlSearch ? p : { ...p, search: urlSearch, page: 1 }));
  }, [urlSearch]);

  const load = () => dispatch(fetchUsers(Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ''))));
  useEffect(() => {
    load();
  }, [q, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setQ((p) => ({ ...p, page: 1, ...patch }));
  const columns = [
    {
      key: 'username', label: 'User', sortable: true,
      render: (r) => (
        <div className="cell-user">
          <Avatar name={r.username} size="sm" online={Boolean(r.online)} />
          <div><strong>{r.displayName || r.username}</strong><small>@{r.username}</small></div>
        </div>
      ),
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'gamesPlayed', label: 'Games', sortable: true },
    { key: 'createdAt', label: 'Joined', sortable: true, render: (r) => fmtDate(r.createdAt) },
    { key: 'lastLoginAt', label: 'Last login', render: (r) => fmtDate(r.lastLoginAt) },
  ];

  const rowActions = (r) => [
    { label: 'View details', icon: faEye, onClick: () => setDrawerId(r.id) },
    { label: 'Open full page', icon: faUpRightFromSquare, onClick: () => navigate(`/users/${r.id}`) },
    r.status === 'BLOCKED'
      ? { label: 'Unblock', icon: faCircleCheck, hidden: !canBlock, onClick: () => setConfirm({ user: r, action: 'unblock' }) }
      : { label: 'Block', icon: faBan, danger: true, hidden: !canBlock, onClick: () => setConfirm({ user: r, action: 'block' }) },
  ];

  const runAction = async (reason) => {
    const { user, action } = confirm;
    const r = await dispatch(userAction({ id: user.id, action, body: { reason } }));
    setConfirm(null);
    if (userAction.fulfilled.match(r)) toast.success(`User ${action}ed`);
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Search, review and manage players" />
      <Card>
        <div className="toolbar">
          <SearchBar value={q.search} onChange={(search) => set({ search })} placeholder="Search username or email" />
          <FilterDropdown label="Status filter" value={q.status} onChange={(v) => set({ status: v })} allLabel="All statuses"
            options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }, { value: 'BLOCKED', label: 'Blocked' }]} />
        </div>
        <DataTable columns={columns} rows={items} loading={status === 'loading'} error={status === 'failed' ? error : null} onRetry={load}
          sort={q.sort} onSort={(sort) => set({ sort })} onRowClick={(r) => setDrawerId(r.id)} rowActions={rowActions}
          meta={meta} onPage={(page) => setQ((p) => ({ ...p, page }))} empty="No users match these filters" />
      </Card>
      <Drawer open={Boolean(drawerId)} title="User" wide onClose={() => { setDrawerId(null); dispatch(clearSelected()); }}>
        {drawerId && (
          <>
            <button type="button" className="btn btn-link" onClick={() => navigate(`/users/${drawerId}`)}>Open full page</button>
            <UserDetail id={drawerId} />
          </>
        )}
      </Drawer>
      <ConfirmationDialog open={Boolean(confirm)} danger={confirm?.action === 'block'} withReason busy={saving}
        title={`${confirm?.action === 'block' ? 'Block' : 'Unblock'} user`} confirmLabel={confirm?.action === 'block' ? 'Block' : 'Unblock'}
        message={`Are you sure you want to ${confirm?.action} ${confirm?.user?.username}? This is recorded in the audit log.`}
        onConfirm={runAction} onCancel={() => setConfirm(null)} />
    </>
  );
}
