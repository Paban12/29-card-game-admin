import { useState } from 'react';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileCsv } from '@fortawesome/free-solid-svg-icons';
import { fetchAllRows, historyApi } from '../api/historyApi';
import { usersApi } from '../api/usersApi';
import useFormValidation from '../hooks/useFormValidation';
import { DateField } from '../components/form/Fields';
import { Card, PageHeader } from '../components/ui';
import { AUDIT_CSV, GAME_CSV, ROBOT_CSV, coinCsv } from './History';
import { downloadCsv, toCsv } from '../utils/csv';
import { notBefore, validDate } from '../utils/validators';

const USER_CSV = [
  { key: 'username', label: 'Username' }, { key: 'email', label: 'Email' }, { key: 'status', label: 'Status' },
  { key: 'level', label: 'Level', value: (r) => r.profile?.level }, { key: 'gamesPlayed', label: 'Games', value: (r) => r.profile?.gamesPlayed },
  { key: 'gamesWon', label: 'Wins', value: (r) => r.profile?.gamesWon }, { key: 'createdAt', label: 'Joined' }, { key: 'lastLoginAt', label: 'Last login' },
];

const SETS = [
  { key: 'games', label: 'Game history', fetcher: historyApi.games, columns: GAME_CSV, dated: true },
  { key: 'coins', label: 'Coin transactions', fetcher: historyApi.coins, columns: coinCsv, dated: true },
  { key: 'purchases', label: 'Store purchases', fetcher: historyApi.purchases, columns: coinCsv, dated: true },
  { key: 'robots', label: 'Robot actions', fetcher: historyApi.robots, columns: ROBOT_CSV, dated: true },
  { key: 'audit', label: 'Admin audit log', fetcher: (p) => historyApi.audit({ ...p, type: 'admin' }), columns: AUDIT_CSV, dated: true },
  { key: 'users', label: 'Players', fetcher: (p) => usersApi.list({ ...p, sort: '-createdAt' }), columns: USER_CSV, dated: false },
];
const CAP = 5000;
const SCHEMA = { from: [validDate()], to: [validDate(), notBefore('from')] };

/** One place to download any dataset as CSV, optionally limited to a date range. Real data, up to 5,000 rows each. */
export default function DataExport() {
  const [busy, setBusy] = useState(null);
  const form = useFormValidation({ initial: { from: '', to: '' }, schema: SCHEMA, onSubmit: async () => true });

  const run = async (set) => {
    const res = await form.handleSubmit();
    if (!res.ok) return;
    setBusy(set.key);
    try {
      const { from, to } = form.values;
      const rows = await fetchAllRows(set.fetcher, set.dated ? { from, to } : {}, CAP);
      if (!rows.length) { toast.info(`No ${set.label.toLowerCase()} in this range`); return; }
      downloadCsv(`${set.key}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(set.columns, rows));
      toast.success(`${set.label}: ${rows.length} row${rows.length === 1 ? '' : 's'} exported${rows.length >= CAP ? ` (first ${CAP})` : ''}`);
    } catch (e) {
      toast.error(e.message || 'Export failed');
    } finally { setBusy(null); }
  };

  return (
    <>
      <PageHeader title="Data export" subtitle="Download real data as CSV. The date range applies to every dataset except Players." />
      <Card className="reveal">
        <div className="toolbar date-range" role="group" aria-label="Date range">
          <DateField label="From" f={form.field('from')} />
          <DateField label="To" f={form.field('to')} />
        </div>
        <ul className="export-grid">
          {SETS.map((s) => (
            <li key={s.key}>
              <strong>{s.label}</strong>
              <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={() => run(s)} aria-label={`Download ${s.label} CSV`}>
                <FontAwesomeIcon icon={faFileCsv} /> {busy === s.key ? 'Preparing...' : 'Download CSV'}
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
