import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFileCsv } from '@fortawesome/free-solid-svg-icons';
import { Card, DataTable, Drawer, FilterDropdown, PageHeader, SearchBar } from '../ui';
import { DateField } from '../form/Fields';
import useFormValidation from '../../hooks/useFormValidation';
import { notBefore, validateAll, validDate } from '../../utils/validators';
import { downloadCsv, toCsv } from '../../utils/csv';
import { fetchAllRows } from '../../api/historyApi';

const NONE = {};
const DATE_SCHEMA = { from: [validDate()], to: [validDate(), notBefore('from', 'the start date')] };

/**
 * One reusable history page: search, type filter, extra filters, date range (end must not precede start), sort, pagination,
 * CSV export of the current filtered view, detail drawer. Mobile gets the stacked card layout from DataTable.
 */
export default function HistoryList({
  title, subtitle, fetcher, columns, csvColumns, csvName, searchPlaceholder = 'Search', typeOptions, typeLabel = 'Type', typeParam = 'type', typeDefault = '',
  filters = [], defaultSort = '-createdAt', detail, detailTitle = 'Details', defaultParams = NONE, emptyMessage = 'Nothing matches these filters', dateFrom = true,
}) {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState({ search: '', type: typeDefault, userId: sp.get('userId') || '', from: '', to: '', sort: defaultSort, page: 1, limit: 10, ...Object.fromEntries(filters.map((f) => [f.name, '']))});
  const [state, setState] = useState({ rows: [], meta: null, status: 'loading', error: null });
  const [sel, setSel] = useState(null);
  const [exporting, setExporting] = useState(false);
  const seq = useRef(0);

  const params = useMemo(() => {
    const { type, ...rest } = q;
    return { ...defaultParams, ...rest, ...(type ? { [typeParam]: type } : {}) };
  }, [q, defaultParams, typeParam]);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const res = await fetcher(params);
      if (id !== seq.current) return;
      setState({ rows: Array.isArray(res?.data) ? res.data : res?.data?.items || [], meta: res?.meta || null, status: 'ok', error: null });
    } catch (e) {
      if (id === seq.current) setState({ rows: [], meta: null, status: 'failed', error: e.message || 'Could not load data' });
    }
  }, [fetcher, params]);

  useEffect(() => { load(); }, [load]);

  const dates = useFormValidation({ initial: { from: '', to: '' }, schema: DATE_SCHEMA, onSubmit: async () => true });
  const { from, to } = dates.values;
  useEffect(() => {
    // apply the range only while it is valid; invalid ranges show their error and leave the list untouched
    if (Object.keys(validateAll(DATE_SCHEMA, { from, to })).length) return;
    setQ((p) => (p.from === from && p.to === to ? p : { ...p, from, to, page: 1 }));
  }, [from, to]);

  const set = (patch) => setQ((p) => ({ ...p, page: 1, ...patch }));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows = await fetchAllRows(fetcher, params);
      if (!rows.length) { toast.info('There is nothing to export for this view'); return; }
      downloadCsv(`${csvName || 'export'}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(csvColumns, rows));
      toast.success(`Exported ${rows.length} row${rows.length === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error(e.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} actions={(
        <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={exporting || state.status === 'loading'}>
          <FontAwesomeIcon icon={faFileCsv} /> {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      )} />
      <Card className="reveal">
        <div className="toolbar">
          <SearchBar value={q.search} onChange={(search) => set({ search })} placeholder={searchPlaceholder} />
          {typeOptions && <FilterDropdown label={typeLabel} value={q.type} onChange={(type) => set({ type })} allLabel={typeDefault ? undefined : `All ${typeLabel.toLowerCase()}s`} options={typeOptions} />}
          {filters.map((f) => (
            <FilterDropdown key={f.name} label={f.label} value={q[f.name]} onChange={(v) => set({ [f.name]: v })} allLabel={f.allLabel || f.label} options={f.options} />
          ))}
          {q.userId && <button type="button" className="chip chip-remove" onClick={() => { setSp({}); set({ userId: '' }); }}>Player filter on - clear</button>}
        </div>
        {dateFrom && (
          <div className="toolbar date-range" role="group" aria-label="Date range">
            <DateField label="From" f={dates.field('from')} max={to || undefined} />
            <DateField label="To" f={dates.field('to')} min={from || undefined} />
            {(q.from || q.to) && <button type="button" className="btn btn-ghost btn-sm" onClick={() => dates.reset({ from: '', to: '' })}>Clear dates</button>}
          </div>
        )}
        <DataTable columns={columns} rows={state.rows} loading={state.status === 'loading'} error={state.status === 'failed' ? state.error : null} onRetry={load}
          sort={q.sort} onSort={(sort) => set({ sort })} onRowClick={detail ? setSel : undefined} meta={state.meta} onPage={(page) => setQ((p) => ({ ...p, page }))} empty={emptyMessage} />
      </Card>
      {detail && (
        <Drawer open={Boolean(sel)} title={detailTitle} wide onClose={() => setSel(null)}>
          {sel && detail(sel)}
        </Drawer>
      )}
    </>
  );
}
