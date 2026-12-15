import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import rewardsAdminApi from '../api/rewardsAdminApi';
import { Card } from './ui';
import { useCan } from './Can';
import MissionTemplates from './MissionTemplates';

/** Daily mission templates (editable) and the lucky-spin reward table (weights editable with settings.edit). */
export default function MissionsSpinCard() {
  const canEdit = useCan('settings.edit');
  const [spin, setSpin] = useState([]);
  const [weights, setWeights] = useState({});

  useEffect(() => {
    let alive = true;
    rewardsAdminApi.spinTable().then((r) => { if (alive) setSpin(r?.data || []); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const total = spin.filter((r) => r.active).reduce((n, r) => n + (r.weight || 0), 0);
  const saveWeight = async (row) => {
    try {
      const res = await rewardsAdminApi.updateSpinReward(row.key, { weight: Number(weights[row.key]) });
      setSpin((rows) => rows.map((r) => (r.key === row.key ? { ...r, ...(res?.data || {}) } : r)));
      setWeights((w) => { const { [row.key]: _gone, ...rest } = w; return rest; });
      toast.success('Spin weight saved');
    } catch (e) { toast.error('Could not save weight'); }
  };

  return (
    <>
      <MissionTemplates />
      <Card title="Lucky spin reward table">
        <div className="table-wrap" style={{ overflowX: 'auto' }}>
          <table className="table" data-testid="spin-table">
            <thead><tr><th>Reward</th><th>Weight</th><th>Chance</th><th /></tr></thead>
            <tbody>
              {spin.map((r) => {
                const w = weights[r.key] ?? r.weight;
                return (
                  <tr key={r.key} data-testid={`spin-row-${r.key}`}>
                    <td><b>{r.kind === 'XP' ? `${r.amount} XP` : `${r.amount} coins`}</b></td>
                    <td>{canEdit ? <input type="number" min="0" aria-label={`${r.key} weight`} value={w} onChange={(e) => setWeights({ ...weights, [r.key]: e.target.value })} style={{ width: 80 }} /> : r.weight}</td>
                    <td>{r.active && total ? `${Math.round((r.weight / total) * 100)}%` : '-'}</td>
                    <td>{canEdit && weights[r.key] !== undefined && Number(weights[r.key]) !== r.weight && <button type="button" className="btn btn-primary btn-sm" onClick={() => saveWeight(r)}>Save</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
