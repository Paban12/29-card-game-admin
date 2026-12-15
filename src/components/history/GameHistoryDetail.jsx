import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { historyApi } from '../../api/historyApi';
import PlayingCard, { SuitIcon } from '../cards/PlayingCard';
import { Badge, EmptyState, KeyValues, LoadingSkeleton, MiniTable } from '../ui';
import { fmtDate } from '../../utils/helpers';

export const fmtDuration = (sec) => {
  if (sec === null || sec === undefined) return '-';
  const m = Math.floor(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${sec % 60}s`;
};

export const teamNames = (players = []) => ['A', 'B'].map((t) => `${t}: ${players.filter((p) => p.team === t).map((p) => p.username).join(' + ') || '-'}`);

/** Compact "17 by A, x2" text for a round's contract. */
export const contractText = (r) => (r.contractAmount ? `${r.contractAmount} by ${r.contractTeam || '?'}${r.multiplier > 1 ? ` x${r.multiplier}` : ''}` : 'no bid');

const seatName = (players, seat) => (players.find((p) => p.seat === seat) || {}).username || `Seat ${seat}`;

function PairInfo({ info }) {
  if (!info || !info.hasTrumpPair) return <span className="muted">-</span>;
  return <span>Pair K+Q: bid {info.originalBid} to {info.adjustedBid} ({info.pairAdjustment >= 0 ? '+' : ''}{info.pairAdjustment}), team {info.pairOwnerTeam}</span>;
}

/** Full record of one finished game, loaded from /admin/history/games/:id. Hands are never shown. */
export default function GameHistoryDetail({ id }) {
  const [state, setState] = useState({ status: 'loading', game: null, error: null });
  useEffect(() => {
    let live = true;
    setState({ status: 'loading', game: null, error: null });
    historyApi.game(id).then((r) => live && setState({ status: 'ok', game: r.data, error: null }))
      .catch((e) => live && setState({ status: 'failed', game: null, error: e.message }));
    return () => { live = false; };
  }, [id]);

  if (state.status === 'loading') return <LoadingSkeleton lines={6} />;
  if (state.status === 'failed') return <EmptyState title="Could not load this game" message={state.error} />;
  const g = state.game;
  const doubles = (g.doubleHistory || []).filter((d) => d.state && d.state !== 'NONE');
  const tricksByRound = (g.tricks || []).reduce((m, t) => ({ ...m, [t.round]: [...(m[t.round] || []), t] }), {});

  return (
    <div className="game-detail" data-testid="game-history-detail">
      <div className="user-head">
        <Badge value={g.status} /> <Badge value={g.variant} />
        {g.winnerTeam && <Badge value={`Team ${g.winnerTeam} won`} tone="success" />}
      </div>
      <KeyValues data={{
        game: g.id, room: g.roomId || '-', teams: teamNames(g.players).join('  |  '), score: g.scoreA === null ? '-' : `A ${g.scoreA} - B ${g.scoreB}`,
        started: fmtDate(g.startedAt), ended: fmtDate(g.endedAt), duration: fmtDuration(g.durationSec),
      }} />
      <p><Link to={`/games/${g.id}`}>Open the full audit view</Link></p>

      <h4>Rounds</h4>
      {g.rounds.length === 0 ? <p className="muted">No rounds were recorded for this game.</p> : (
        <div className="table-wrap">
          <table className="table compact stack">
            <thead><tr><th>Round</th><th>Contract</th><th>Trump</th><th>Result</th><th>Points A / B</th><th>Pair info</th></tr></thead>
            <tbody>
              {g.rounds.map((r) => (
                <tr key={r.round}>
                  <td data-label="Round">{r.round}</td>
                  <td data-label="Contract">{contractText(r)}</td>
                  <td data-label="Trump">{r.trumpSuit ? <SuitIcon suit={r.trumpSuit} /> : '-'}</td>
                  <td data-label="Result">{r.success === null || r.success === undefined ? '-' : <Badge value={r.success ? 'Made' : 'Failed'} tone={r.success ? 'success' : 'danger'} />}</td>
                  <td data-label="Points A / B">{r.gamePointsDelta ? `${r.gamePointsDelta.A ?? 0} / ${r.gamePointsDelta.B ?? 0}` : '-'}</td>
                  <td data-label="Pair info"><PairInfo info={r.pairInfo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h4>Double / redouble</h4>
      <MiniTable rows={doubles.map((d) => ({ round: d.round, state: d.state, multiplier: `x${d.multiplier}`, by: d.by, at: d.at }))} empty="No double or redouble in this game" />

      <h4>Bidding</h4>
      <MiniTable rows={g.bids.map((b) => ({ round: b.round, player: seatName(g.players, b.seat), action: b.action, amount: b.amount, robot: b.isRobot }))} empty="No bids were recorded" />

      <h4>Tricks</h4>
      {!g.tricksStored ? (
        <p className="muted" data-testid="tricks-not-stored">The cards played in each trick were not stored for this game, so only the round summary above is available.</p>
      ) : Object.entries(tricksByRound).map(([round, tricks]) => (
        <div key={round} className="trick-round">
          <h5>Round {round}</h5>
          {tricks.map((t) => (
            <div key={t.trickNumber} className="trick-row">
              <span className="muted">Trick {t.trickNumber}</span>
              <div className="trick-cards">
                {t.plays.map((p) => (
                  <figure key={`${p.seat}-${p.card}`} className={t.winnerSeat === p.seat ? 'winner' : ''}>
                    <PlayingCard code={p.card} width={40} flip />
                    <figcaption>{seatName(g.players, p.seat)}</figcaption>
                  </figure>
                ))}
              </div>
              <span className="muted">{t.winnerSeat === null ? '' : `won by ${seatName(g.players, t.winnerSeat)} (${t.points} pts)`}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
