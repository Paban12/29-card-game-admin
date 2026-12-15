import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchActiveGames, fetchGameById, fetchGames } from '../features/games/gamesSlice';
import { faEye } from '@fortawesome/free-solid-svg-icons';
import { Badge, Card, DataTable, FilterDropdown, KeyValues, LoadingSkeleton, MiniTable, PageHeader, Pagination, Tabs } from '../components/ui';
import LiveTable from '../components/cards/LiveTable';
import { fmtDate } from '../utils/helpers';

export const fmtRound = (r) => {
  const n = r?.round ?? r?.roundNumber ?? r?.rounds?.length;
  return n ? `Round ${n}` : '-';
};
export const fmtRb = (rb) => (rb ? `A ${rb.A?.red ?? 0}R/${rb.A?.black ?? 0}B - B ${rb.B?.red ?? 0}R/${rb.B?.black ?? 0}B` : '-');
export const fmtEnd = (g) => (g?.matchStatus === 'COMPLETED' ? `Completed - Team ${g.winnerTeam ?? '-'} won` : g?.matchStatus === 'IN_PROGRESS' || g?.status === 'PLAYING' ? 'In progress' : (g?.status || '-'));
export const fmtMatch = (m) => (m ? `A ${m.A ?? 0} - B ${m.B ?? 0}` : '-');

export default function Games() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, meta, status, active } = useSelector((s) => s.games);
  const [view, setView] = useState('active');
  const [q, setQ] = useState({ status: '', page: 1, limit: 10 });

  useEffect(() => {
    if (view === 'active') dispatch(fetchActiveGames());
    else dispatch(fetchGames(Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ''))));
  }, [view, q, dispatch]);

  const columns = [
    { key: 'id', label: 'Game', render: (r) => <Link to={`/games/${r.id || r.gameId}`}>{String(r.id || r.gameId).slice(0, 8)}</Link> },
    { key: 'roomName', label: 'Room', render: (r) => r.roomName || r.roomId || '-' },
    { key: 'phase', label: 'Phase', render: (r) => <Badge value={r.phase || r.status} /> },
    { key: 'players', label: 'Players', render: (r) => (Array.isArray(r.players) ? r.players.map((p) => p.username).join(', ') : r.players ?? '-') },
    { key: 'round', label: 'Round', render: (r) => fmtRound(r) },
    { key: 'multiplier', label: 'x', render: (r) => (r.multiplier ? `x${r.multiplier}` : '-') },
    { key: 'score', label: 'Match score', render: (r) => fmtMatch(r.matchScore) },
    { key: 'redBlack', label: 'Red / Black', render: (r) => fmtRb(r.redBlack) },
    { key: 'matchStatus', label: 'Match', render: (r) => fmtEnd(r) },
    { key: 'roundsPlayed', label: 'Rounds played', render: (r) => r.roundsPlayed ?? '-' },
    { key: 'humans', label: 'Humans / Robots', render: (r) => `${r.humans ?? '-'} / ${r.robots ?? '-'}` },
    { key: 'startedAt', label: 'Started', render: (r) => fmtDate(r.startedAt || r.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Live Games" subtitle="Read-only monitoring. Hands, bids, cards and scores cannot be changed." />
      <Card>
        <div className="toolbar">
          <Tabs tabs={[{ key: 'active', label: 'Active' }, { key: 'all', label: 'All games' }]} value={view} onChange={setView} />
          {view === 'all' && (
            <FilterDropdown label="Status filter" value={q.status} onChange={(v) => setQ({ ...q, status: v, page: 1 })} allLabel="All statuses" options={['PLAYING', 'COMPLETED', 'CANCELLED']} />
          )}
        </div>
        {view === 'active' && active.length > 0 && (
          <div className="live-tables" aria-label="Live card tables">
            {active.slice(0, 6).map((g) => <LiveTable key={g.id || g.gameId} game={g} />)}
          </div>
        )}
        <DataTable columns={columns} rows={view === 'active' ? active : items} loading={view === 'all' && status === 'loading'}
          onRowClick={(r) => navigate(`/games/${r.id || r.gameId}`)} empty="No games"
          rowActions={(r) => [{ label: 'View details', icon: faEye, onClick: () => navigate(`/games/${r.id || r.gameId}`) }]} />
        {view === 'all' && <Pagination meta={meta} onPage={(page) => setQ({ ...q, page })} />}
      </Card>
    </>
  );
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'bidding', label: 'Bidding' },
  { key: 'plays', label: 'Card plays' },
  { key: 'rounds', label: 'Rounds' },
  { key: 'doubling', label: 'Double history' },
  { key: 'variant', label: 'Variant' },
  { key: 'tricks', label: 'Tricks' },
  { key: 'robots', label: 'Robot activity' },
  { key: 'connection', label: 'Disconnects' },
  { key: 'audit', label: 'Audit log' },
];

export function GameDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { selected: g, selectedStatus } = useSelector((s) => s.games);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    dispatch(fetchGameById(id));
  }, [id, dispatch]);

  if (selectedStatus === 'loading' && !g) return <LoadingSkeleton lines={6} />;
  if (!g) return <p className="muted">Game not found</p>;

  const state = g.state || g;
  const bids = g.bids || state.bidding?.history || [];
  const trump = state.trump || g.trump;
  const multiplier = g.multiplier ?? state.multiplier ?? 1;
  const matchScore = g.matchScore ?? state.matchScore ?? null;
  const roundResults = g.roundResults || state.roundResults || [];
  const roundRows = (g.rounds || []).map((r) => {
    const res = roundResults.find((x) => x.round === r.round) || {};
    const d = r.gamePointsDelta || res.gamePointsDelta || {};
    return {
      round: r.round,
      dealerSeat: r.dealerSeat,
      status: r.status,
      bid: r.contractAmount ?? res.bid ?? '-',
      declarer: r.contractTeam ?? res.declarerTeam ?? '-',
      multiplier: `x${r.multiplier ?? res.multiplier ?? 1}`,
      result: (r.success ?? res.success) === undefined || (r.success ?? res.success) === null ? '-' : (r.success ?? res.success) ? 'Made' : 'Failed',
      deltaA: d.A ?? '-',
      deltaB: d.B ?? '-',
      total: res.matchScore ? `${res.matchScore.A} / ${res.matchScore.B}` : '-',
      redBlack: fmtRb(res.redBlack),
    };
  });
  const roundTable = roundRows.length ? roundRows : roundResults.map((r) => ({
    round: r.round, dealerSeat: r.dealerSeat, bid: r.bid, declarer: r.declarerTeam, multiplier: `x${r.multiplier ?? 1}`,
    result: r.success ? 'Made' : 'Failed', deltaA: r.gamePointsDelta?.A, deltaB: r.gamePointsDelta?.B, total: r.matchScore ? `${r.matchScore.A} / ${r.matchScore.B}` : '-', redBlack: fmtRb(r.redBlack),
  }));
  const doubleHistory = g.doubleHistory || [];
  const variantName = g.variant || state.rules?.variant || 'STANDARD';
  const variantRows = (g.rounds || []).map((r) => ({
    round: r.round,
    trumpSelection: r.trumpSelectionMode || '-',
    seventhCard: r.seventhCard ? (r.seventhCard.card ? `${r.seventhCard.status} (${r.seventhCard.card})` : r.seventhCard.status) : '-',
    jokerPick: r.jokerPick ? (r.jokerPick.hit ? `slot ${r.jokerPick.slot + 1}: joker` : `slot ${r.jokerPick.slot + 1}: miss`) : '-',
  }));
  const jokerPlays = (g.jokerPlays || []).map((p) => ({ seat: p.seat, card: p.card }));
  const plays = g.plays || (g.tricks || []).flatMap((t) => (t.plays || []).map((p) => ({ trick: t.trickNumber, ...p })));

  return (
    <>
      <PageHeader title={`Game ${String(g.id || id).slice(0, 8)}`} subtitle="Read-only view. Player hands are never shown." />
      <Card>
        <div className="user-head"><Badge value={state.phase || g.phase || g.status} /> <span className="muted">Trick {state.trickNumber ?? '-'}</span>
          {' '}<span data-testid="detail-round">{fmtRound({ round: g.round ?? state.round ?? g.rounds?.length, totalRounds: g.totalRounds ?? state.totalRounds })}</span>
          {' '}<Badge value={`x${multiplier}`} />
          {' '}<Badge value={variantName} />
          {' '}<span data-testid="detail-match">Match {fmtMatch(matchScore)}</span>
          {' '}<span data-testid="detail-end">{fmtEnd(g)} - {g.roundsPlayed ?? roundResults.length} rounds played - first to +{g.winTarget ?? state.winTarget ?? 6}</span>
          {' '}<span data-testid="detail-redblack">{fmtRb(g.redBlack ?? state.redBlack)}</span>
        </div>
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        {tab === 'overview' && (
          <>
            <h4>Players & teams</h4>
            <MiniTable rows={(state.players || g.players || []).map(({ seat, team, username, isRobot, connected, cardCount }) => ({ seat, team, username, isRobot, connected, cardCount }))} />
            <h4>Trump & contract</h4>
            <KeyValues data={{ trump: trump ? JSON.stringify(trump) : 'not selected', contract: JSON.stringify(state.contract ?? null), currentTurnSeat: state.currentTurnSeat, dealerSeat: state.dealerSeat }} />
            <h4>Scores</h4>
            <KeyValues data={{ teamA: JSON.stringify(state.scores?.A ?? null), teamB: JSON.stringify(state.scores?.B ?? null), match: JSON.stringify(state.matchScore ?? null), matchStatus: g.matchStatus ?? '-', winnerTeam: g.winnerTeam ?? '-', roundsPlayed: g.roundsPlayed ?? roundResults.length, winTarget: g.winTarget ?? '-', maxRounds: g.maxRounds ?? '-', redBlack: fmtRb(g.redBlack ?? state.redBlack) }} />
          </>
        )}
        {tab === 'rounds' && <div data-testid="rounds-table"><MiniTable rows={roundTable} empty="No rounds yet" /></div>}
        {tab === 'doubling' && <div data-testid="double-history"><MiniTable rows={doubleHistory} empty="No double / redouble recorded" /></div>}
        {tab === 'variant' && (
          <div data-testid="variant-tab">
            <KeyValues data={{ variant: variantName, seventhCardMode: String(Boolean(g.rules?.seventhCardMode)), jokerMode: String(Boolean(g.rules?.jokerMode)), jokerPick: String(Boolean(g.rules?.jokerPick)), jokerCount: g.rules?.jokerCount, jokerPoints: g.rules?.jokerPoints }} />
            <h4>Per round</h4>
            <MiniTable rows={variantRows} empty="No rounds yet" />
            <h4>Joker plays</h4>
            <MiniTable rows={jokerPlays} empty="No jokers played" />
          </div>
        )}
        {tab === 'bidding' && <MiniTable rows={bids} empty="No bids" />}
        {tab === 'plays' && <MiniTable rows={plays} empty="No cards played" />}
        {tab === 'tricks' && <MiniTable rows={(g.tricks || []).map(({ trickNumber, leadSeat, winnerSeat, points, plays: pl }) => ({ trickNumber, leadSeat, winnerSeat, points, plays: (pl || []).map((p) => `${p.seat}:${p.card}`).join(' ') }))} empty="No tricks completed" />}
        {tab === 'robots' && <MiniTable rows={(g.robotActivity || []).map(({ seat, robotName, difficulty, actionType, payload, delayMs, success, createdAt }) => ({ seat, robotName, difficulty, actionType, payload, delayMs, success, createdAt }))} empty="No robot activity" />}
        {tab === 'connection' && <MiniTable rows={g.disconnects || g.disconnectHistory || []} empty="No disconnects" />}
        {tab === 'audit' && <MiniTable rows={g.audit || g.auditLog || []} empty="No audit entries" />}
      </Card>
    </>
  );
}
