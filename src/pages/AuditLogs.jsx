import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAuditLogs } from '../features/activity/activitySlice';
import {
  Card, DataTable, Drawer, FilterDropdown, KeyValues, PageHeader, SearchBar,
} from '../components/ui';
import { fmtDate } from '../utils/helpers';

const TYPES = [{ value: 'admin', label: 'Admin actions' }, { value: 'game', label: 'Game audit' }, { value: 'user', label: 'User activity' }];

export default function AuditLogs() {
  const dispatch = useDispatch();
  const { items, meta, status, error } = useSelector((s) => s.activity);
  const [q, setQ] = useState({ page: 1, limit: 15, type: 'admin', action: '' });
  const [search, setSearch] = useState('');
  const [sel, setSel] = useState(null);

  const load = () => dispatch(fetchAuditLogs(Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ''))));
  useEffect(() => {
    load();
  }, [q, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  // The server filters by log type and exact action; free text narrows the loaded page.
  const rows = useMemo(() => {
    const t = search.trim().toLowerCase();
    return t ? items.filter((r) => JSON.stringify(r).toLowerCase().includes(t)) : items;
  }, [items, search]);

  const columns = [
    { key: 'createdAt', label: 'Time', render: (r) => fmtDate(r.createdAt) },
    { key: 'adminName', label: 'Admin', render: (r) => r.adminName || r.adminEmail || r.adminId || r.userId || '-' },
    { key: 'action', label: 'Action', render: (r) => <code>{r.action || r.type || '-'}</code> },
    { key: 'entityType', label: 'Entity', render: (r) => `${r.entityType || ''} ${r.entityId ? String(r.entityId).slice(0, 8) : ''}`.trim() || '-' },
    { key: 'ip', label: 'IP', render: (r) => r.ip || '-' },
  ];

  return (
    <>
      <PageHeader title="Audit logs" subtitle="Append-only record of admin actions" />
      <Card>
        <div className="toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Filter this page" />
          <FilterDropdown label="Log type" value={q.type} onChange={(type) => setQ({ ...q, type, page: 1 })} options={TYPES} />
          <SearchBar value={q.action} onChange={(action) => setQ({ ...q, action, page: 1 })} placeholder="Exact action, e.g. user.block" />
        </div>
        <DataTable columns={columns} rows={rows} loading={status === 'loading'} error={status === 'failed' ? error : null} onRetry={load}
          onRowClick={setSel} meta={meta} onPage={(page) => setQ({ ...q, page })} empty="No audit entries match" />
      </Card>
      <Drawer open={Boolean(sel)} title="Audit entry" onClose={() => setSel(null)}>
        {sel && <KeyValues data={sel} />}
      </Drawer>
    </>
  );
}
