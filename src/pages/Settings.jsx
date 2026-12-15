import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { fetchSettings, saveRuleProfile, saveSettings } from '../features/settings/settingsSlice';
import { setNotificationPref } from '../features/notifications/notificationsSlice';
import Can, { useCan } from '../components/Can';
import { Card, LoadingSkeleton, PageHeader, Tabs, Toggle } from '../components/ui';
import { SETTINGS_SECTIONS } from '../components/layout/navConfig';
import { fetchThemeCatalog } from '../features/rewards/rewardsAdminSlice';
import GameRulesConfig from '../components/GameRulesConfig';
import MissionsSpinCard from '../components/MissionsSpinCard';

const REWARD_FIELDS = [
  ['signupBonus', 'Signup bonus (coins)'], ['winCoins', 'Coins for winning a game'], ['roundWinCoins', 'Coins for winning a round'],
  ['levelUpCoinsPerLevel', 'Level-up coins per level'],
];
const XP_FIELDS = [['gamePlayed', 'XP: game played'], ['gameWon', 'XP: game won'], ['roundWon', 'XP: round won'], ['contractMade', 'XP: contract made']];
const NOTIFY = [
  ['dashboard', 'Dashboard statistics refreshed'], ['rooms', 'Room status changes'], ['games', 'Live game updates'], ['robots', 'Robot status changes'],
];

/** Number input with inline validation. */
function NumField({ label, value, onChange, min = 0, max, ariaLabel }) {
  const n = value === '' || value === undefined || value === null ? NaN : Number(value);
  let error = '';
  if (Number.isNaN(n)) error = value === undefined ? '' : 'Enter a number';
  else if (n < min) error = `Must be at least ${min}`;
  else if (max !== undefined && n > max) error = `Must be at most ${max}`;
  return (
    <label>{label}
      <input type="number" min={min} max={max} aria-label={ariaLabel} aria-invalid={Boolean(error)} value={value ?? ''} onChange={onChange} />
      {error && <span className="field-error" role="alert">{error}</span>}
    </label>
  );
}
const hasError = (v, min = 0, max, int = false) => v !== undefined && v !== null && (v === '' || Number.isNaN(Number(v)) || Number(v) < min || (max !== undefined && Number(v) > max) || (int && !Number.isInteger(Number(v))));

/** Backend settings are keyed groups: robots.config, game.settings, general.settings, rewards.settings. */
export default function Settings() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const section = SETTINGS_SECTIONS.some((s) => s.key === params.get('section')) ? params.get('section') : 'general';
  const { values, profiles, status, saving } = useSelector((s) => s.settings);
  const themes = useSelector((s) => s.rewards.themes);
  const prefs = useSelector((s) => s.notifications.prefs);
  const canEdit = useCan('settings.edit');
  const [form, setForm] = useState({});

  useEffect(() => {
    dispatch(fetchSettings());
    dispatch(fetchThemeCatalog());
  }, [dispatch]);
  useEffect(() => setForm(values), [values]);

  const group = (g, k, v) => setForm({ ...form, [g]: { ...(form[g] || {}), [k]: v } });
  const num = (g, k) => (e) => group(g, k, e.target.value === '' ? '' : Number(e.target.value));
  const robots = form['robots.config'] || {};
  const game = form['game.settings'] || {};
  const general = form['general.settings'] || {};
  const rewards = form['rewards.settings'];
  const profile = profiles.find((p) => p.isDefault) || profiles[0];
  const rules = profile?.config || {};

  const [ruleEdits, setRuleEdits] = useState({});
  useEffect(() => setRuleEdits({}), [profile?.id]);
  const rule = { ...rules, ...ruleEdits };
  const setRule = (k, v) => setRuleEdits({ ...ruleEdits, [k]: v });
  const setRules = (patch) => setRuleEdits((e) => ({ ...e, ...patch }));
  const [roomVariants, setRoomVariants] = useState(null);
  const allowRoomVariants = roomVariants === null ? Boolean(game.allowRoomVariants) : roomVariants;
  const submitGameRules = async () => {
    await submitRules();
    const r = await dispatch(saveSettings({ 'game.settings': { allowRoomVariants } }));
    if (saveSettings.fulfilled.match(r)) setRoomVariants(null);
  };
  const ruleNum = (k) => (e) => setRule(k, e.target.value === '' ? '' : Number(e.target.value));

  const submitRules = async () => {
    if (!profile) return;
    const r = await dispatch(saveRuleProfile({ id: profile.id, name: profile.name, isDefault: Boolean(profile.isDefault), config: { ...rules, ...ruleEdits } }));
    if (saveRuleProfile.fulfilled.match(r)) {
      toast.success('Rule profile saved');
      setRuleEdits({});
    } else toast.error(r.payload || 'Could not save rule profile');
  };

  const invalid = hasError(robots.waitSeconds, 0, 600) || hasError(game.turnTimeoutSeconds) || hasError(game.reconnectWindowSeconds)
    || hasError(game.trickPauseMs, 0, 10000)
    || hasError(game.winTarget, 3, 12, true) || hasError(game.maxRounds, 6, 200, true) || hasError(game.eventDelayMs, 0, 15000, true) || (general.appName !== undefined && !String(general.appName).trim())
    || (rewards && (REWARD_FIELDS.some(([k]) => hasError(rewards[k])) || XP_FIELDS.some(([k]) => hasError(rewards.xp?.[k]))
      || (rewards.dailyRewards || []).some((n) => hasError(n))));

  const submit = async (e) => {
    e.preventDefault();
    if (invalid) { toast.error('Fix the highlighted fields first'); return; }
    const body = {
      'robots.config': { waitSeconds: robots.waitSeconds },
      'game.settings': {
        turnTimeoutSeconds: game.turnTimeoutSeconds,
        reconnectWindowSeconds: game.reconnectWindowSeconds,
        trickPauseMs: game.trickPauseMs,
        winTarget: game.winTarget,
        maxRounds: game.maxRounds,
        eventDelayMs: game.eventDelayMs,
        chatEnabled: Boolean(game.chatEnabled),
      },
      'general.settings': {
        maintenanceMode: Boolean(general.maintenanceMode),
        registrationOpen: Boolean(general.registrationOpen),
        appName: general.appName,
      },
    };
    if (rewards) {
      body['rewards.settings'] = {
        ...Object.fromEntries(REWARD_FIELDS.map(([k]) => [k, Number(rewards[k])])),
        dailyRewards: (rewards.dailyRewards || []).map(Number),
        xp: Object.fromEntries(XP_FIELDS.map(([k]) => [k, Number(rewards.xp?.[k])])),
      };
    }
    const r = await dispatch(saveSettings(body));
    if (saveSettings.fulfilled.match(r)) toast.success('Settings saved');
  };
  const cancel = () => { setForm(values); setRuleEdits({}); setRoomVariants(null); };
  const show = (key) => ({ hidden: section !== key, 'data-section': key });

  return (
    <>
      <PageHeader title="Settings" subtitle="Game rules and platform behaviour" />
      <Tabs tabs={SETTINGS_SECTIONS} value={section} onChange={(k) => setParams({ section: k })} />
      {status === 'loading' && !Object.keys(values).length && <Card><LoadingSkeleton lines={5} /></Card>}
      <form onSubmit={submit} aria-label="Settings form">
        <fieldset disabled={!canEdit} className="plain">
          <div {...show('general')}>
            <Card title="Platform">
              <div className="form form-grid">
                <label>App name
                  <input value={general.appName ?? ''} aria-invalid={general.appName !== undefined && !String(general.appName).trim()} onChange={(e) => group('general.settings', 'appName', e.target.value)} />
                  {general.appName !== undefined && !String(general.appName).trim() && <span className="field-error" role="alert">App name is required</span>}
                </label>
                <Toggle label="Maintenance mode" checked={general.maintenanceMode} onChange={(v) => group('general.settings', 'maintenanceMode', v)} />
                <Toggle label="Registration open" checked={general.registrationOpen} onChange={(v) => group('general.settings', 'registrationOpen', v)} />
              </div>
            </Card>
            <Card title="Table themes (read-only catalog)">
              <div className="table-wrap">
                <table className="table stack" data-testid="theme-catalog">
                  <thead><tr><th>Theme</th><th>Access</th><th>Price</th><th>Min level</th><th>Colours</th></tr></thead>
                  <tbody>
                    {themes.map((t) => (
                      <tr key={t.key}>
                        <td data-label="Theme"><b>{t.name}</b><br /><small className="muted">{t.key}</small></td>
                        <td data-label="Access">{t.access}</td>
                        <td data-label="Price">{t.access === 'COIN' ? t.price : '-'}</td>
                        <td data-label="Min level">{t.minLevel}</td>
                        <td data-label="Colours">{[t.felt.base, t.rim.color, t.cardBack.primary, t.accent].map((c) => <span key={c} title={c} style={{ display: 'inline-block', width: 18, height: 18, borderRadius: 6, background: c, marginRight: 4, border: '1px solid rgba(0,0,0,.15)' }} />)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div {...show('game')}>
            <Card title="Game rules">
              <div className="form form-grid">
                <NumField label="Turn timeout (sec)" value={game.turnTimeoutSeconds} onChange={num('game.settings', 'turnTimeoutSeconds')} />
                <NumField label="Reconnect window (sec)" value={game.reconnectWindowSeconds} onChange={num('game.settings', 'reconnectWindowSeconds')} />
                <NumField label="Trick-win pause (ms)" max={10000} ariaLabel="trickPauseMs" value={game.trickPauseMs} onChange={num('game.settings', 'trickPauseMs')} />
                <NumField label="Win target: first to + (3-12)" min={3} max={12} ariaLabel="winTarget" value={game.winTarget} onChange={num('game.settings', 'winTarget')} />
                <NumField label="Safety cap: max rounds (6-200)" min={6} max={200} ariaLabel="maxRounds" value={game.maxRounds} onChange={num('game.settings', 'maxRounds')} />
                <NumField label="Event pause (ms, 0-15000)" max={15000} ariaLabel="eventDelayMs" value={game.eventDelayMs} onChange={num('game.settings', 'eventDelayMs')} />
                <p className="muted">Win target and max rounds apply to new matches only. The event pause holds the table after round/match results, trump reveal, pair, double and bid-won announcements.</p>
                <Toggle label="In-game chat enabled" checked={game.chatEnabled} onChange={(v) => group('game.settings', 'chatEnabled', v)} />
              </div>
            </Card>
            <Card title={profile ? `Default rule profile - ${profile.name}` : 'Default rule profile'}>
              <p className="muted">Bid limits are read-only. Match rules are on the Match tab.</p>
              <dl className="kv">
                <div><dt>Minimum bid</dt><dd>{rules.minBid ?? '-'}</dd></div>
                <div><dt>Maximum bid</dt><dd>{rules.maxBid ?? '-'}</dd></div>
                <div><dt>Win target (first to +)</dt><dd>{game.winTarget ?? rules.targetScore ?? '-'}</dd></div>
                <div><dt>Last trick bonus</dt><dd>{rules.lastTrickBonus ?? '-'}</dd></div>
              </dl>
            </Card>
            {profile && (
              <GameRulesConfig rule={rule} setRules={setRules} game={{ ...game, allowRoomVariants }} setGame={(p) => setRoomVariants(p.allowRoomVariants)}
                onSave={submitGameRules} saving={saving} disabled={!canEdit} />
            )}
          </div>

          <div {...show('rewards')}>
            <Card title="Rewards and levelling">
              {!rewards ? <p className="muted">Reward settings were not returned by the server.</p> : (
                <div className="form">
                  <div className="form-grid">
                    {REWARD_FIELDS.map(([k, label]) => (
                      <NumField key={k} label={label} value={rewards[k]} onChange={(e) => setForm({ ...form, 'rewards.settings': { ...rewards, [k]: e.target.value === '' ? '' : Number(e.target.value) } })} />
                    ))}
                    {XP_FIELDS.map(([k, label]) => (
                      <NumField key={k} label={label} value={rewards.xp?.[k]}
                        onChange={(e) => setForm({ ...form, 'rewards.settings': { ...rewards, xp: { ...(rewards.xp || {}), [k]: e.target.value === '' ? '' : Number(e.target.value) } } })} />
                    ))}
                  </div>
                  <h4>Daily login rewards (day 1 to 7)</h4>
                  <div className="form-grid">
                    {(rewards.dailyRewards || []).map((n, i) => (
                      <NumField key={i} label={`Day ${i + 1}`} value={n}
                        onChange={(e) => setForm({ ...form, 'rewards.settings': { ...rewards, dailyRewards: rewards.dailyRewards.map((x, j) => (j === i ? (e.target.value === '' ? '' : Number(e.target.value)) : x)) } })} />
                    ))}
                  </div>
                </div>
              )}
            </Card>
            <MissionsSpinCard />
          </div>

          <div {...show('match')}>
            {profile ? (
              <Card title="Match rules (first to +target)">
                <div className="form form-grid" data-testid="match-rules">
                  <p className="muted" data-testid="match-ending-note">A match has no fixed number of rounds: it ends when a team reaches +{game.winTarget ?? 6} (or the other team reaches -{game.winTarget ?? 6}). Set the target and the safety cap in Game rules.</p>
                  <label className="check">
                    <input type="checkbox" aria-label="enableDouble" checked={Boolean(rule.enableDouble)} onChange={(e) => setRule('enableDouble', e.target.checked)} /> Enable double / redouble
                  </label>
                  <label>Double timeout (sec)
                    <input type="number" min="1" aria-label="doubleTimeoutSeconds" value={rule.doubleTimeoutSeconds ?? ''} onChange={ruleNum('doubleTimeoutSeconds')} />
                  </label>
                  <label>Delay between rounds (ms)
                    <input type="number" min="0" aria-label="roundDelayMs" value={rule.roundDelayMs ?? ''} onChange={ruleNum('roundDelayMs')} />
                  </label>
                  <label>First dealer seat (0-3)
                    <select aria-label="firstDealerSeat" value={rule.firstDealerSeat ?? 0} onChange={(e) => setRule('firstDealerSeat', Number(e.target.value))}>
                      {[0, 1, 2, 3].map((n) => <option key={n} value={n}>Player {n + 1}</option>)}
                    </select>
                  </label>
                </div>
                <Can permission="settings.edit">
                  <div className="form-actions">
                    <button type="button" className="btn btn-primary" disabled={saving || !Object.keys(ruleEdits).length} onClick={submitRules}>Save match rules</button>
                  </div>
                </Can>
              </Card>
            ) : <Card title="Match rules (first to +target)"><p className="muted">No rule profile was returned by the server.</p></Card>}
          </div>

          <div {...show('robots')}>
            <Card title="Robots">
              <div className="form form-grid">
                <NumField label="Waiting time before robots join (sec)" max={600} value={robots.waitSeconds} onChange={num('robots.config', 'waitSeconds')} />
              </div>
              <p className="muted" style={{ marginTop: 12 }}>Profiles, difficulty and enable / disable live on the <Link to="/robots">Robots page</Link>.</p>
            </Card>
          </div>
        </fieldset>

        <div {...show('notifications')}>
          <Card title="Notifications">
            <p className="muted">Choose which live admin events appear in the header bell. Stored in this browser only.</p>
            <div className="form-grid">
              {NOTIFY.map(([k, label]) => (
                <Toggle key={k} label={label} checked={prefs[k] !== false} onChange={(value) => dispatch(setNotificationPref({ key: k, value }))} />
              ))}
            </div>
          </Card>
        </div>

        {section !== 'notifications' && (
          <Can permission="settings.edit">
            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={cancel}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || invalid}>{saving ? 'Saving...' : 'Save settings'}</button>
            </div>
          </Can>
        )}
      </form>
    </>
  );
}
