import { Link } from 'react-router-dom';
import HistoryList from '../components/history/HistoryList';
import GameHistoryDetail, { contractText, fmtDuration, teamNames } from '../components/history/GameHistoryDetail';
import { SuitIcon } from '../components/cards/PlayingCard';
import { Badge, KeyValues, StatusBadge } from '../components/ui';
import { historyApi } from '../api/historyApi';
import { fmtDate } from '../utils/helpers';

const coinTone = (n) => (n < 0 ? 'danger' : 'success');
const Amount = ({ n }) => <span className={`amount ${n < 0 ? 'neg' : 'pos'}`}>{n > 0 ? '+' : ''}{n}</span>;

// ---------------------------------------------------------------- game history
export const GAME_CSV = [
  { key: 'id', label: 'Game ID' }, { key: 'roomId', label: 'Room' }, { key: 'status', label: 'Status' }, { key: 'variant', label: 'Variant' },
  { key: 'teams', label: 'Teams', value: (r) => teamNames(r.players).join(' | ') },
  { key: 'bids', label: 'Contracts', value: (r) => r.rounds.map((x) => `R${x.round}: ${contractText(x)}`).join('; ') },
  { key: 'trumps', label: 'Trump by round', value: (r) => r.rounds.map((x) => `R${x.round}:${x.trumpSuit || '-'}`).join(' ') },
  { key: 'winnerTeam', label: 'Winner' }, { key: 'scoreA', label: 'Score A' }, { key: 'scoreB', label: 'Score B' },
  { key: 'roundsPlayed', label: 'Rounds' }, { key: 'durationSec', label: 'Duration (s)' }, { key: 'startedAt', label: 'Started' }, { key: 'endedAt', label: 'Ended' },
];

export function GameHistory() {
  const columns = [
    { key: 'id', label: 'Game', render: (r) => <code>{String(r.id).slice(0, 8)}</code> },
    { key: 'roomId', label: 'Room', render: (r) => (r.roomId ? <Link to={`/rooms/${r.roomId}`} onClick={(e) => e.stopPropagation()}>{String(r.roomId).slice(0, 8)}</Link> : '-') },
    { key: 'players', label: 'Teams', render: (r) => teamNames(r.players).map((t) => <div key={t}>{t}</div>) },
    {
      key: 'contracts', label: 'Bids',
      render: (r) => (r.rounds.length ? r.rounds.map((x) => (
        <span key={x.round} className="chip">{x.contractAmount || '-'}{x.trumpSuit && <SuitIcon suit={x.trumpSuit} size={12} />}{x.multiplier > 1 ? ` x${x.multiplier}` : ''}</span>
      )) : '-'),
    },
    { key: 'winnerTeam', label: 'Winner', render: (r) => (r.winnerTeam ? <Badge value={`Team ${r.winnerTeam}`} tone="success" /> : <StatusBadge value={r.status} />) },
    { key: 'score', label: 'Score', render: (r) => (r.scoreA === null ? '-' : `${r.scoreA} : ${r.scoreB}`) },
    { key: 'roundsPlayed', label: 'Rounds' },
    { key: 'durationSec', label: 'Duration', render: (r) => fmtDuration(r.durationSec) },
    { key: 'startedAt', label: 'Date', sortable: true, render: (r) => fmtDate(r.startedAt) },
  ];
  return (
    <HistoryList title="Game history" subtitle="Every finished match with its rounds, contracts and result" fetcher={historyApi.games} columns={columns}
      csvColumns={GAME_CSV} csvName="game-history" searchPlaceholder="Player name, game id or room id" defaultSort="-startedAt"
      typeLabel="Status" typeParam="status" typeOptions={[{ value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }]}
      filters={[{ name: 'variant', label: 'Variant', allLabel: 'All variants', options: ['STANDARD', 'SEVENTH_CARD', 'JOKER'] }]}
      detail={(r) => <GameHistoryDetail id={r.id} />} detailTitle="Game record" emptyMessage="No finished games match these filters" />
  );
}

// ---------------------------------------------------------------- coins & purchases
const COIN_TYPES = ['DAILY_CLAIM', 'ACHIEVEMENT', 'GAME_WIN', 'GAME_ENTRY', 'THEME_PURCHASE', 'STORE_PURCHASE', 'ADMIN_ADJUST', 'SIGNUP_BONUS', 'LEVEL_UP'];
export const coinCsv = [
  { key: 'createdAt', label: 'Time' }, { key: 'username', label: 'User' }, { key: 'userId', label: 'User ID' }, { key: 'type', label: 'Type' },
  { key: 'amount', label: 'Amount' }, { key: 'balanceAfter', label: 'Balance after' }, { key: 'refId', label: 'Reference' }, { key: 'note', label: 'Note' },
];
const coinDetail = (r) => <KeyValues data={{ time: fmtDate(r.createdAt), user: r.username || r.userId, type: r.type, amount: r.amount, balanceAfter: r.balanceAfter, reference: r.refId, note: r.note || '-', transaction: r.id }} />;

export function CoinHistory() {
  const columns = [
    { key: 'createdAt', label: 'Time', sortable: true, render: (r) => fmtDate(r.createdAt) },
    { key: 'username', label: 'User', render: (r) => (r.userId ? <Link to={`/users/${r.userId}`} onClick={(e) => e.stopPropagation()}>{r.username || String(r.userId).slice(0, 8)}</Link> : '-') },
    { key: 'type', label: 'Type', render: (r) => <StatusBadge value={r.type} tone="primary" /> },
    { key: 'amount', label: 'Amount', sortable: true, render: (r) => <Amount n={r.amount} tone={coinTone(r.amount)} /> },
    { key: 'balanceAfter', label: 'Balance after' },
    { key: 'note', label: 'Note', render: (r) => r.note || r.refId || '-' },
  ];
  return (
    <HistoryList title="Coin history" subtitle="Every coin credit and debit across all players" fetcher={historyApi.coins} columns={columns} csvColumns={coinCsv}
      csvName="coin-transactions" searchPlaceholder="Player name or email" typeLabel="Type" typeOptions={COIN_TYPES}
      filters={[{ name: 'direction', label: 'Direction', allLabel: 'Credits and debits', options: [{ value: 'credit', label: 'Credits' }, { value: 'debit', label: 'Debits' }] }]}
      detail={coinDetail} detailTitle="Transaction" emptyMessage="No coin transactions match these filters" />
  );
}

export function PurchaseHistory() {
  const columns = [
    { key: 'createdAt', label: 'Time', sortable: true, render: (r) => fmtDate(r.createdAt) },
    { key: 'username', label: 'Player', render: (r) => (r.userId ? <Link to={`/users/${r.userId}`} onClick={(e) => e.stopPropagation()}>{r.username || String(r.userId).slice(0, 8)}</Link> : '-') },
    { key: 'refId', label: 'Item', render: (r) => <code>{r.refId}</code> },
    { key: 'type', label: 'Kind', render: (r) => <StatusBadge value={r.type === 'THEME_PURCHASE' ? 'Table theme' : 'Store item'} tone="info" /> },
    { key: 'amount', label: 'Price', sortable: true, render: (r) => `${Math.abs(r.amount)} coins` },
    { key: 'balanceAfter', label: 'Balance after' },
  ];
  return (
    <HistoryList title="Store purchases" subtitle="What players bought with coins" fetcher={historyApi.purchases} columns={columns} csvColumns={coinCsv}
      csvName="store-purchases" searchPlaceholder="Player name or email" typeLabel="Kind"
      typeOptions={[{ value: 'STORE_PURCHASE', label: 'Store item' }, { value: 'THEME_PURCHASE', label: 'Table theme' }]}
      detail={coinDetail} detailTitle="Purchase" emptyMessage="No purchases match these filters" />
  );
}

// ---------------------------------------------------------------- robots
export const ROBOT_CSV = [
  { key: 'createdAt', label: 'Time' }, { key: 'robotName', label: 'Robot' }, { key: 'difficulty', label: 'Difficulty' }, { key: 'actionType', label: 'Action' },
  { key: 'seat', label: 'Seat' }, { key: 'gameId', label: 'Game' }, { key: 'delayMs', label: 'Think time (ms)' }, { key: 'success', label: 'Success' }, { key: 'error', label: 'Error' },
];

export function RobotHistory() {
  const columns = [
    { key: 'createdAt', label: 'Time', sortable: true, render: (r) => fmtDate(r.createdAt) },
    { key: 'robotName', label: 'Robot', render: (r) => r.robotName || '-' },
    { key: 'difficulty', label: 'Level', render: (r) => <StatusBadge value={r.difficulty} tone="primary" /> },
    { key: 'actionType', label: 'Action', render: (r) => <code>{r.actionType}</code> },
    { key: 'gameId', label: 'Game', render: (r) => (r.gameId ? <Link to={`/games/${r.gameId}`} onClick={(e) => e.stopPropagation()}>{String(r.gameId).slice(0, 8)}</Link> : '-') },
    { key: 'delayMs', label: 'Think time', sortable: true, render: (r) => `${r.delayMs} ms` },
    { key: 'success', label: 'Result', render: (r) => <StatusBadge value={r.success ? 'OK' : 'Failed'} tone={r.success ? 'success' : 'danger'} /> },
  ];
  return (
    <HistoryList title="Robot actions" subtitle="What the robots did, and how long they took" fetcher={historyApi.robots} columns={columns} csvColumns={ROBOT_CSV}
      csvName="robot-actions" searchPlaceholder="Robot name" typeLabel="Result" typeParam="success"
      typeOptions={[{ value: 'true', label: 'Succeeded' }, { value: 'false', label: 'Failed' }]}
      filters={[{ name: 'difficulty', label: 'Level', allLabel: 'All levels', options: ['EASY', 'MEDIUM', 'HARD', 'EXPERT'] }]}
      detail={(r) => <KeyValues data={{ time: fmtDate(r.createdAt), robot: r.robotName, level: r.difficulty, action: r.actionType, seat: r.seat, game: r.gameId, thinkMs: r.delayMs, result: r.success ? 'OK' : 'Failed', error: r.error || '-', payload: r.payload }} />}
      detailTitle="Robot action" emptyMessage="No robot actions match these filters" />
  );
}

// ---------------------------------------------------------------- audit log
export const AUDIT_CSV = [
  { key: 'createdAt', label: 'Time' }, { key: 'who', label: 'Who', value: (r) => r.adminEmail || r.adminId || r.userId || '' }, { key: 'action', label: 'Action' },
  { key: 'entityType', label: 'Entity' }, { key: 'entityId', label: 'Entity ID' }, { key: 'ip', label: 'IP' }, { key: 'before', label: 'Before' }, { key: 'after', label: 'After' },
];

export function AuditHistory() {
  const columns = [
    { key: 'createdAt', label: 'Time', sortable: true, render: (r) => fmtDate(r.createdAt) },
    { key: 'who', label: 'Who', render: (r) => r.adminEmail || r.adminName || r.adminId || r.userId || '-' },
    { key: 'action', label: 'Action', render: (r) => <code>{r.action || r.type || '-'}</code> },
    { key: 'entityType', label: 'Entity', render: (r) => `${r.entityType || ''} ${r.entityId ? String(r.entityId).slice(0, 8) : ''}`.trim() || '-' },
    { key: 'ip', label: 'IP', render: (r) => r.ip || '-' },
  ];
  return (
    <HistoryList title="Audit logs" subtitle="Append-only record of admin actions" fetcher={historyApi.audit} columns={columns} csvColumns={AUDIT_CSV}
      csvName="audit-log" searchPlaceholder="Action contains, e.g. user.block" typeLabel="Log" typeDefault="admin" typeOptions={[{ value: 'admin', label: 'Admin actions' }, { value: 'game', label: 'Game audit' }, { value: 'user', label: 'User activity' }]}
      detail={(r) => <KeyValues data={r} />} detailTitle="Audit entry" emptyMessage="No audit entries match" />
  );
}
