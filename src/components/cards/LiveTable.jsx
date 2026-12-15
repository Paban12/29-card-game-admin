import PlayingCard from './PlayingCard';
import { Badge } from '../ui';

const POS = ['bottom', 'left', 'top', 'right']; // seat order around the table

/** Red / black race to +target: red cells for a positive net score, black for a negative one (match ends at +target or -target). */
export function LiveMeter({ matchScore, redBlack, target = 6 }) {
  const t = Math.max(1, Number(target) || 6);
  return (
    <div className="live-meter" data-testid="live-meter" aria-label={`First to +${t}`}>
      {['A', 'B'].map((team) => {
        const net = Number(matchScore?.[team]) || 0;
        const rb = redBlack?.[team] || { red: 0, black: 0 };
        const n = Math.min(t, Math.abs(net));
        return (
          <div key={team} className="live-meter__row" data-testid={`live-meter-${team}`}>
            <b>{team}</b>
            <span className="live-meter__bar" style={{ display: 'inline-flex', gap: 1 }}>
              {Array.from({ length: t * 2 }, (_, i) => {
                const black = i < t;
                const pos = black ? t - i : i - t + 1;
                const on = pos <= n && ((black && net < 0) || (!black && net > 0));
                return <i key={i} data-testid={on ? `live-on-${black ? 'black' : 'red'}` : undefined} style={{ width: 6, height: 8, borderRadius: 1, background: on ? (black ? '#111' : '#e5484d') : 'rgba(128,128,128,0.35)', outline: on && black ? '1px solid #bbb' : 'none' }} />;
              })}
            </span>
            <span>{net > 0 ? `+${net}` : net} ({rb.red} red / {rb.black} black)</span>
          </div>
        );
      })}
      <small className="muted">First to +{t}</small>
    </div>
  );
}

/** Mini card table for a live game: the cards currently on the table, drawn as SVG. Hands are never shown (the API does not send them). */
export default function LiveTable({ game }) {
  const st = game.state || {};
  const players = game.players || st.players || [];
  const plays = st.currentTrick?.plays || [];
  const name = (seat) => (players.find((p) => p.seat === seat) || {}).username || `Seat ${seat}`;
  return (
    <article className="live-table" data-testid="live-table" aria-label={`Live game ${String(game.id || game.gameId).slice(0, 8)}`}>
      <header>
        <strong>{String(game.id || game.gameId).slice(0, 8)}</strong>
        <Badge value={st.phase || game.phase || game.status} />
        {st.trickNumber ? <small className="muted">trick {st.trickNumber}</small> : null}
      </header>
      <div className="felt">
        {[0, 1, 2, 3].map((seat) => {
          const play = plays.find((p) => p.seat === seat);
          return (
            <div key={seat} className={`seat seat-${POS[seat]} ${st.currentTurnSeat === seat ? 'turn' : ''}`}>
              <span className="seat-name">{name(seat)}</span>
              {play ? <PlayingCard code={play.card} width={34} flip /> : <span className="seat-empty" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
      <LiveMeter matchScore={game.matchScore || st.matchScore} redBlack={game.redBlack || st.redBlack} target={game.winTarget || st.winTarget} />
      {plays.length === 0 && <small className="muted">No cards on the table right now.</small>}
    </article>
  );
}
