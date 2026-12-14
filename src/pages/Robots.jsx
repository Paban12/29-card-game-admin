import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { fetchRobotConfig, saveRobotConfig, ROBOT_FIELDS } from '../features/robot/robotSlice';
import { Card, LoadingSkeleton, MiniTable, PageHeader, StatusBadge } from '../components/ui';
import RobotProfiles from '../components/RobotProfiles';

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD', 'EXPERT'];

export default function Robots() {
  const dispatch = useDispatch();
  const { config, profiles, activity, status, saving } = useSelector((s) => s.robot);
  const [form, setForm] = useState(config);

  useEffect(() => {
    dispatch(fetchRobotConfig());
  }, [dispatch]);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const num = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) });

  const submit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(ROBOT_FIELDS.filter((k) => form[k] !== undefined).map((k) => [k, form[k]]));
    const r = await dispatch(saveRobotConfig(body));
    if (saveRobotConfig.fulfilled.match(r)) toast.success('Robot configuration saved');
  };

  return (
    <>
      <PageHeader title="Robot players" subtitle="Configure bots that fill empty seats"
        actions={<StatusBadge value={config.enabled ? 'ENABLED' : 'DISABLED'} />} />
      {status === 'loading' && <Card><LoadingSkeleton lines={4} /></Card>}
      <Card title="Configuration">
        <form className="form form-grid" onSubmit={submit} aria-label="Robot configuration">
          <label className="check"><input type="checkbox" checked={Boolean(form.enabled)} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> Enable robots</label>
          <label>Wait before robots join (sec)<input type="number" min="0" max="600" value={form.waitSeconds ?? 0} onChange={num('waitSeconds')} /></label>
          <label>Difficulty
            <select value={form.defaultDifficulty || 'MEDIUM'} onChange={(e) => setForm({ ...form, defaultDifficulty: e.target.value })}>
              {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label>Thinking delay min (ms)<input type="number" min="0" value={form.thinkMinMs ?? 0} onChange={num('thinkMinMs')} /></label>
          <label>Thinking delay max (ms)<input type="number" min="0" value={form.thinkMaxMs ?? 0} onChange={num('thinkMaxMs')} /></label>
          <div className="wide">
            <small className="muted">Robot name pool (read-only)</small>
            <div className="btn-row">{(config.names || []).map((n) => <StatusBadge key={n} value={n} tone="info" />)}</div>
          </div>
          <div className="wide"><button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save configuration'}</button></div>
        </form>
      </Card>
      <RobotProfiles />
      <Card title="Robot activity log"><MiniTable rows={activity} empty="No robot activity" /></Card>
    </>
  );
}
