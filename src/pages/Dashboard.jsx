import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  faUsers, faUserCheck, faSignal, faDoorOpen, faDoorClosed, faHourglassHalf, faGamepad, faFlagCheckered,
  faRobot, faUserPlus, faUserSlash, faCalendarWeek, faCalendarDays, faClockRotateLeft, faPlay,
} from '@fortawesome/free-solid-svg-icons';
import { fetchCharts, fetchDashboard } from '../features/dashboard/dashboardSlice';
import { fetchActiveGames } from '../features/games/gamesSlice';
import {
  Card, ChartCard, EmptyState, LoadingSkeleton, PageHeader, StatCard, StatusBadge, trendPercent,
} from '../components/ui';
import { DashboardHero, InsightsWidgets, SystemHealth } from '../components/DashboardWidgets';
import { fmtDate, fmtNum } from '../utils/helpers';

const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return 0;
};

/** Value of `key` in the bucket before today (index len-2) of a daily series, or null when the series has no such bucket. */
const yesterday = (series, key) => (Array.isArray(series) && series.length >= 2 ? Number(series[series.length - 2]?.[key]) : null);

export default function Dashboard() {
  const dispatch = useDispatch();
  const {
    stats, charts, recent, status, lastUpdated, chartRange, chartsStatus,
  } = useSelector((s) => s.dashboard);
  const active = useSelector((s) => s.games.active);

  useEffect(() => {
    dispatch(fetchDashboard(chartRange));
    dispatch(fetchActiveGames());
  }, [dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = status === 'loading' && !lastUpdated;
  const reg = stats.registrations || {};
  const daily = pick(reg, 'daily') || pick(stats, 'newUsersToday');

  // Trends compare today's live figure with yesterday's bucket of the daily chart series; shown only when both are real numbers.
  const t = {
    daily: trendPercent(daily, yesterday(charts.registrations, 'registrations')),
    games: trendPercent(pick(stats, 'gamesToday'), yesterday(charts.games, 'games')),
    completed: trendPercent(pick(stats, 'completedGamesToday'), yesterday(charts.completedVsAbandoned, 'completed')),
    robots: trendPercent(pick(stats, 'robotActionsToday'), yesterday(charts.robotActions, 'robotActions')),
  };

  const sections = [
    ['Users', [
      ['Total Users', pick(stats, 'totalUsers'), faUsers, 'indigo'],
      ['Active Users', pick(stats, 'activeUsers'), faUserCheck, 'green'],
      ['Blocked Users', pick(stats, 'blockedUsers'), faUserSlash, 'red'],
      ['Online Users', pick(stats, 'onlinePlayers', 'onlineUsers'), faSignal, 'cyan'],
    ]],
    ['Rooms', [
      ['Active Rooms', pick(stats, 'activeRooms'), faDoorOpen, 'green'],
      ['Waiting Rooms', pick(stats, 'waitingRooms'), faHourglassHalf, 'amber'],
      ['Playing Rooms', pick(stats, 'playingRooms'), faDoorClosed, 'indigo'],
      ['Active Games', pick(stats, 'activeGames'), faGamepad, 'violet'],
    ]],
    ['Games', [
      ['Games Today', pick(stats, 'gamesToday'), faPlay, 'indigo', t.games],
      ['Completed Today', pick(stats, 'completedGamesToday'), faFlagCheckered, 'green', t.completed],
      ['Robot Actions Today', pick(stats, 'robotActionsToday'), faRobot, 'violet', t.robots],
    ]],
    ['Registrations', [
      ['Registrations (Daily)', daily, faUserPlus, 'cyan', t.daily],
      ['Registrations (Weekly)', pick(reg, 'weekly'), faCalendarWeek, 'cyan'],
      ['Registrations (Monthly)', pick(reg, 'monthly'), faCalendarDays, 'cyan'],
    ]],
  ];

  const userStatus = [
    { name: 'Active', value: pick(stats, 'activeUsers') },
    { name: 'Blocked', value: pick(stats, 'blockedUsers') },
  ].filter((d) => d.value > 0);

  const chartLoading = chartsStatus === 'loading' || loading;
  const range = { range: chartRange, onRangeChange: (days) => dispatch(fetchCharts(days)), loading: chartLoading };

  return (
    <>
      <PageHeader title="Dashboard" subtitle={lastUpdated ? `Live - updated ${new Date(lastUpdated).toLocaleTimeString()}` : 'Platform overview'} />
      <DashboardHero subtitle="Live numbers from your players, rooms and games" />
      {sections.map(([heading, cards]) => (
        <section key={heading} className="stat-section" aria-label={`${heading} statistics`}>
          <h4>{heading}</h4>
          <div className="stat-grid">
            {cards.map(([label, value, icon, tone, trend]) => (
              <StatCard key={label} label={label} value={fmtNum(value)} icon={icon} tone={tone} trend={trend} loading={loading} />
            ))}
          </div>
        </section>
      ))}

      <InsightsWidgets />
      <SystemHealth />

      <div className="grid-2">
        <ChartCard title="User registrations" type="area" data={charts.registrations} {...range} />
        <ChartCard title="Games started" type="bar" data={charts.games} {...range} />
        <ChartCard title="Completed vs abandoned" type="stacked" data={charts.completedVsAbandoned} {...range}
          emptyMessage="The server did not return completed / abandoned game counts." />
        <ChartCard title="Active vs blocked users" type="pie" data={userStatus} loading={loading} height={240} />
        <ChartCard title="Daily game activity" type="line" data={charts.activity} {...range}
          emptyMessage="The server did not return daily game activity." />
        <ChartCard title="Robot activity" type="area" data={charts.robotActions} {...range} />
        <ChartCard title="Room usage (rooms created)" type="bar" data={charts.rooms} {...range}
          emptyMessage="The server did not return room usage." />
      </div>

      <div className="grid-2">
        <Card title="Recent activity" actions={<FaLink to="/audit-logs">Audit logs</FaLink>}>
          {loading ? <LoadingSkeleton lines={5} /> : recent.length === 0 ? (
            <EmptyState icon={faClockRotateLeft} title="No recent activity" message="Admin actions will appear here." />
          ) : (
            <ul className="list">
              {recent.slice(0, 8).map((a, i) => (
                <li key={a.id || i}>
                  <span><strong>{a.action}</strong> <small className="muted">{a.entityType}</small></span>
                  <small className="muted">{fmtDate(a.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={`Active games (${active.length})`} actions={<FaLink to="/games">View all</FaLink>}>
          {active.length === 0 ? (
            <EmptyState icon={faGamepad} title="No games in progress" message="Live games show up here as they start." />
          ) : (
            <ul className="list">
              {active.slice(0, 8).map((g) => (
                <li key={g.id || g.gameId}>
                  <Link to={`/games/${g.id || g.gameId}`}>{g.roomName || String(g.id || g.gameId).slice(0, 8)}</Link>
                  <StatusBadge value={g.phase || g.status} />
                  <small className="muted">{fmtDate(g.startedAt || g.createdAt)}</small>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function FaLink({ to, children }) {
  return <Link to={to} className="btn btn-link">{children}</Link>;
}
