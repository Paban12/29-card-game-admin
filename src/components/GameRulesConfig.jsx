import { Card } from './ui';

const VARIANT_OFF = { seventhCardMode: false, jokerMode: false, jokerPick: false };

/**
 * "Game Rules Configuration": rule variants of the default rule profile (all OFF = standard 29).
 * `rule` is the merged profile config, `setRules(patch)` records edits, `game` is game.settings.
 * Saved values are snapshotted into every NEW match; running matches keep the rules they started with.
 */
export default function GameRulesConfig({ rule, setRules, game, setGame, onSave, saving, disabled }) {
  const standard = rule.standardMode !== false && !rule.seventhCardMode && !rule.jokerMode;
  const off = disabled || standard;
  const num = (k) => (e) => setRules({ [k]: e.target.value === '' ? '' : Number(e.target.value) });
  const toggleStandard = (on) => setRules(on ? { standardMode: true, ...VARIANT_OFF } : { standardMode: false });
  const toggleJoker = (on) => setRules(on ? { jokerMode: true, standardMode: false } : { jokerMode: false, jokerPick: false });
  const toggleSeventh = (on) => setRules(on ? { seventhCardMode: true, standardMode: false } : { seventhCardMode: false });
  const highest = rule.jokerHighest !== false;
  return (
    <Card title="Game Rules Configuration">
      <p className="muted" data-testid="rules-notice">
        Changes apply to <b>new matches only</b>. A running match keeps the rules snapshot it started with.
      </p>
      <div className="form form-grid" data-testid="game-rules-config">
        <label className="check">
          <input type="checkbox" aria-label="Standard 29 Mode" disabled={disabled} checked={standard} onChange={(e) => toggleStandard(e.target.checked)} /> Standard 29 Mode (turns every variant off)
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Trump Selection" checked disabled readOnly /> Trump Selection (always on)
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Hidden Trump" disabled={disabled} checked={rule.trumpMode !== 'open'} onChange={(e) => setRules({ trumpMode: e.target.checked ? 'hidden' : 'open' })} /> Hidden Trump
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Double" disabled={disabled} checked={rule.enableDouble !== false} onChange={(e) => setRules({ enableDouble: e.target.checked })} /> Double
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Redouble" disabled={disabled || rule.enableDouble === false} checked={rule.enableRedouble !== false} onChange={(e) => setRules({ enableRedouble: e.target.checked })} /> Redouble
        </label>
        <label>Match Rounds
          <input type="number" min="1" max="20" aria-label="Match Rounds" disabled={disabled} value={rule.matchRounds ?? 6} onChange={num('matchRounds')} />
        </label>

        <label className="check">
          <input type="checkbox" aria-label="7th Card Mode" disabled={off} checked={Boolean(rule.seventhCardMode)} onChange={(e) => toggleSeventh(e.target.checked)} /> 7th Card Mode
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Lock 7th card until reveal" disabled={off || !rule.seventhCardMode} checked={Boolean(rule.seventhCardLockedUntilReveal)} onChange={(e) => setRules({ seventhCardLockedUntilReveal: e.target.checked })} /> Declarer cannot play the 7th card before reveal
        </label>

        <label className="check">
          <input type="checkbox" aria-label="Joker Mode" disabled={off} checked={Boolean(rule.jokerMode)} onChange={(e) => toggleJoker(e.target.checked)} /> Joker Mode
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Joker Pick" disabled={off || !rule.jokerMode} checked={Boolean(rule.jokerPick)} onChange={(e) => setRules({ jokerPick: e.target.checked })} /> Joker Pick
        </label>
        <label>Number of Jokers
          <select aria-label="Number of Jokers" disabled={off || !rule.jokerMode} value={rule.jokerCount ?? 1} onChange={(e) => setRules({ jokerCount: Number(e.target.value) })}>
            <option value={1}>1 (replaces 7 of Clubs)</option>
            <option value={2}>2 (also replaces 7 of Spades)</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Joker Highest Priority" disabled={off || !rule.jokerMode} checked={highest} onChange={(e) => setRules({ jokerHighest: e.target.checked })} /> Joker Highest Priority ({highest ? 'beats trump' : 'just below the top trump'})
        </label>
        <label>Joker Points
          <input type="number" min="0" max="10" aria-label="Joker Points" disabled={off || !rule.jokerMode} value={rule.jokerPoints ?? 0} onChange={num('jokerPoints')} />
        </label>
        <label>Joker priority (two jokers in a trick)
          <select aria-label="Joker priority" disabled={off || !rule.jokerMode || (rule.jokerCount ?? 1) < 2} value={rule.jokerPriority ?? 'FIRST_PLAYED'} onChange={(e) => setRules({ jokerPriority: e.target.value })}>
            <option value="FIRST_PLAYED">First played wins</option>
            <option value="LAST_PLAYED">Last played wins</option>
          </select>
        </label>
        <label>Joker play restriction
          <select aria-label="Joker play restriction" disabled={off || !rule.jokerMode} value={rule.jokerPlayRestriction ?? 'ANYTIME'} onChange={(e) => setRules({ jokerPlayRestriction: e.target.value })}>
            <option value="ANYTIME">Anytime</option>
            <option value="ONLY_WHEN_CANNOT_FOLLOW">Only when the player cannot follow suit</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" aria-label="Allow room variants" disabled={disabled} checked={Boolean(game.allowRoomVariants)} onChange={(e) => setGame({ allowRoomVariants: e.target.checked })} /> Let players pick a variant preset (Standard / 7th Card / Joker) when creating a room
        </label>
      </div>
      <p className="muted" data-testid="rules-summary">
        Total card points per round: 28 + {rule.jokerMode ? (rule.jokerPick ? 'joker points only when a joker is found' : `${(rule.jokerCount ?? 1) * (rule.jokerPoints ?? 0)} joker point(s)`) : '0 joker points'} + last trick bonus {rule.lastTrickBonus ?? 1}.
      </p>
      {!disabled && (
        <button type="button" className="btn btn-primary" data-testid="save-game-rules" disabled={saving} onClick={onSave}>Save game rules</button>
      )}
    </Card>
  );
}
