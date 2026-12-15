import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCoins, faHeartPulse, faRankingStar, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { historyApi } from '../api/historyApi';
import { useCan } from './Can';
import { CardFan } from './cards/PlayingCard';
import { Card, CountUp, EmptyState, LoadingSkeleton, StatCard } from './ui';
import { fmtNum } from '../utils/helpers';

/** Animated-gradient hero strip at the top of the dashboard, decorated with an SVG card fan. */
export function DashboardHero({ subtitle }) {
  return (
    <div className="hero-header">
      <div>
        <h3>29 Cards control room</h3>
        <p>{subtitle}</p>
      </div>
      <CardFan cards={['AS', 'KH', 'QD', 'JC']} width={44} />
    </div>
  );
}

/** Top players + coins in circulation (GET /admin/dashboard/insights). */
export function InsightsWidgets() {
  const [s, setS] = useState({ status: 'loading', data: null, error: null });
  const load = useCallback(() => {
    setS((x) => ({ ...x, status: 'loading' }));
    historyApi.insights().then((r) => setS({ status: 'ok', data: r.data, error: null })).catch((e) => setS({ status: 'failed', data: null, error: e.message }));
  }, []);
  useEffect(load, [load]);
  const d = s.data;
  const canUsers = useCan('users.view');
  return (
    <>
      <section className="stat-section" aria-label="Economy statistics">
        <h4>Economy</h4>
        <div className="stat-grid">
          <StatCard label="Coins in circulation" value={fmtNum(d?.coins.inCirculation)} icon={faCoins} tone="amber" loading={s.status === 'loading'} hint={d ? `${fmtNum(d.coins.wallets)} wallets` : undefined} />
          <StatCard label="Coins earned (all time)" value={fmtNum(d?.coins.totalEarned)} icon={faCoins} tone="green" loading={s.status === 'loading'} />
          <StatCard label="Coins spent (all time)" value={fmtNum(d?.coins.totalSpent)} icon={faCoins} tone="red" loading={s.status === 'loading'} />
        </div>
      </section>
      <Card title="Top players" className="reveal">
        {s.status === 'loading' && <LoadingSkeleton lines={4} />}
        {s.status === 'failed' && (
          <EmptyState icon={faTriangleExclamation} title="Could not load top players" message={s.error}
            action={<button type="button" className="btn btn-outline btn-sm" onClick={load}>Retry</button>} />
        )}
        {s.status === 'ok' && d.topPlayers.length === 0 && <EmptyState icon={faRankingStar} title="No ranked players yet" message="Players appear here after they finish games." />}
        {s.status === 'ok' && d.topPlayers.length > 0 && (
          <ol className="top-players">
            {d.topPlayers.map((p, i) => (
              <li key={p.userId} style={{ '--i': i }}>
                <span className="rank">{i + 1}</span>
                <span>{canUsers ? <Link to={`/users/${p.userId}`}>{p.displayName || p.username}</Link> : p.displayName || p.username}<small className="muted"> level {p.level}</small></span>
                <span className="muted">{p.gamesWon}/{p.gamesPlayed} wins</span>
                <strong>{p.winRate}%</strong>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}

/** Server health from the public /health endpoint (database state, uptime). */
export function SystemHealth() {
  const [s, setS] = useState({ status: 'loading', data: null });
  const load = useCallback(() => {
    setS((x) => ({ ...x, status: 'loading' }));
    historyApi.health().then((r) => setS({ status: 'ok', data: r.data || r })).catch(() => setS({ status: 'down', data: null }));
  }, []);
  useEffect(load, [load]);
  const d = s.data;
  const ok = s.status === 'ok' && d.status === 'ok';
  const uptime = d ? `${Math.floor(d.uptime / 3600)}h ${Math.floor((d.uptime % 3600) / 60)}m` : '-';
  return (
    <Card title="System health" actions={<button type="button" className="btn btn-link" onClick={load}>Refresh</button>} className="reveal">
      {s.status === 'loading' && <LoadingSkeleton lines={3} />}
      {s.status === 'down' && <EmptyState icon={faTriangleExclamation} title="Server not reachable" message="The health check did not answer." />}
      {s.status === 'ok' && (
        <div className={`health ${ok ? 'good' : 'bad'}`} data-testid="system-health">
          <span className="health-icon"><FontAwesomeIcon icon={faHeartPulse} /></span>
          <div>
            <strong>{ok ? 'All systems normal' : 'Degraded'}</strong>
            <small className="muted">Database {d.db} - up for <CountUp value={uptime} /></small>
          </div>
        </div>
      )}
    </Card>
  );
}
