import PlayingCard from './PlayingCard';
import { Badge } from '../ui';

const POS = ['bottom', 'left', 'top', 'right']; // seat order around the table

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
      {plays.length === 0 && <small className="muted">No cards on the table right now.</small>}
    </article>
  );
}
