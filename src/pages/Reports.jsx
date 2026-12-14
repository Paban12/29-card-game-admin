import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faFlag } from '@fortawesome/free-solid-svg-icons';
import { exportReport, fetchReport } from '../features/reports/reportsSlice';
import Can from '../components/Can';
import { REPORT_TYPES } from '../components/layout/navConfig';
import {
  Card, ChartCard, EmptyState, KeyValues, LoadingSkeleton, MiniTable, PageHeader, Tabs,
} from '../components/ui';

const TREND = ['daily', 'weekly', 'monthly'];

export default function Reports() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const requested = params.get('type');
  const type = REPORT_TYPES.includes(requested) ? requested : 'daily';
  const { rows, summary, status, exporting } = useSelector((s) => s.reports);

  useEffect(() => {
    dispatch(fetchReport(type));
  }, [type, dispatch]);

  const doExport = async () => {
    const r = await dispatch(exportReport(type));
    if (exportReport.fulfilled.match(r)) toast.success('CSV exported');
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Platform activity reports"
        actions={(
          <Can permission="reports.export">
            <button type="button" className="btn btn-primary" onClick={doExport} disabled={exporting}>
              <FontAwesomeIcon icon={faDownload} /> {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </Can>
        )} />
      <Tabs tabs={REPORT_TYPES.map((t) => ({ key: t, label: t[0].toUpperCase() + t.slice(1) }))} value={type} onChange={(t) => setParams({ type: t })} />
      {status === 'loading' ? (
        <Card><LoadingSkeleton lines={8} /></Card>
      ) : (
        <>
          {summary && <Card title="Summary"><KeyValues data={summary} /></Card>}
          {TREND.includes(type) && <ChartCard title={`${type[0].toUpperCase() + type.slice(1)} trend`} data={rows} type="bar" />}
          <Card title="Data"><MiniTable rows={rows} empty="No data for this report" /></Card>
        </>
      )}
      <Card title="Player and suspicious-activity reports">
        <EmptyState icon={faFlag} title="Not available yet"
          message="The server only provides the report types above. It has no player-report or suspicious-activity endpoint, so there is nothing to review or resolve here." />
      </Card>
    </>
  );
}
