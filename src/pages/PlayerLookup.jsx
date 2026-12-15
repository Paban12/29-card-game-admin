import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBan, faCircleCheck, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { usersApi } from '../api/usersApi';
import { useCan } from '../components/Can';
import UserWallet from '../components/UserWallet';
import PlayerTimeline from '../components/history/PlayerTimeline';
import {
  Avatar, Badge, Card, ConfirmationDialog, EmptyState, KeyValues, LoadingSkeleton, PageHeader, SearchBar, Tabs,
} from '../components/ui';
import { fmtDate } from '../utils/helpers';

/** Quick player lookup: find a player, then ban / unban, adjust coins or read the activity timeline without leaving the page. */
export default function PlayerLookup() {
  const canBlock = useCan('users.block');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState({ status: 'idle', items: [], error: null });
  const [selId, setSelId] = useState(null);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 2) { setResults({ status: 'idle', items: [], error: null }); return undefined; }
    let live = true;
    setResults((r) => ({ ...r, status: 'loading' }));
    usersApi.list({ search: term, limit: 8 })
      .then((r) => live && setResults({ status: 'ok', items: r.data || [], error: null }))
      .catch((e) => live && setResults({ status: 'failed', items: [], error: e.message }));
    return () => { live = false; };
  }, [search]);

  const loadUser = useCallback(async (id) => {
    setUser(null);
    try { setUser((await usersApi.get(id)).data); } catch { setSelId(null); }
  }, []);
  useEffect(() => { if (selId) { setTab('overview'); loadUser(selId); } }, [selId, loadUser]);

  const run = async (reason) => {
    setBusy(true);
    try {
      await usersApi.action(user.id, confirm, { reason });
      toast.success(confirm === 'block' ? `${user.username} is banned` : `${user.username} is unbanned`);
      setConfirm(null);
      await loadUser(user.id);
    } catch { /* the API layer already showed the error */ } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Player lookup" subtitle="Find a player and act fast: ban, unban, adjust coins, read their timeline" />
      <div className="grid-2 lookup">
        <Card title="Find a player">
          <SearchBar value={search} onChange={setSearch} placeholder="Username or email (2+ letters)" />
          {results.status === 'loading' && <LoadingSkeleton lines={3} />}
          {results.status === 'failed' && <EmptyState title="Search failed" message={results.error} />}
          {results.status === 'ok' && results.items.length === 0 && <EmptyState icon={faMagnifyingGlass} title="No player found" message="Check the spelling or try the email." />}
          {results.status === 'idle' && <p className="muted">Type at least two letters to search.</p>}
          <ul className="list lookup-results">
            {results.items.map((u) => (
              <li key={u.id}>
                <button type="button" className={`lookup-item ${selId === u.id ? 'active' : ''}`} onClick={() => setSelId(u.id)}>
                  <Avatar name={u.username} size="sm" online={Boolean(u.online)} />
                  <span><strong>{u.username}</strong><small>{u.email}</small></span>
                  <Badge value={u.status} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Player">
          {!selId && <EmptyState title="No player selected" message="Pick someone from the results." />}
          {selId && !user && <LoadingSkeleton lines={5} />}
          {user && (
            <div data-testid="lookup-player">
              <div className="user-head"><Avatar name={user.username} size="lg" online={Boolean(user.online)} /><div><h2>{user.username}</h2><Badge value={user.status} /></div></div>
              {canBlock && (
                <div className="btn-row">
                  {user.status === 'BLOCKED'
                    ? <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirm('unblock')}><FontAwesomeIcon icon={faCircleCheck} /> Unban</button>
                    : <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setConfirm('block')}><FontAwesomeIcon icon={faBan} /> Ban</button>}
                  <Link className="btn btn-ghost btn-sm" to={`/users/${user.id}`}>Full profile</Link>
                </div>
              )}
              <Tabs tabs={[{ key: 'overview', label: 'Overview' }, { key: 'coins', label: 'Coins' }, { key: 'timeline', label: 'Timeline' }]} value={tab} onChange={setTab} />
              {tab === 'overview' && (
                <KeyValues data={{
                  email: user.email, mobile: user.mobile || '-', level: user.profile?.level, played: user.profile?.gamesPlayed, won: user.profile?.gamesWon,
                  joined: fmtDate(user.createdAt), lastLogin: fmtDate(user.lastLoginAt), blockedReason: user.blockedReason || '-',
                }} />
              )}
              {tab === 'coins' && <UserWallet id={user.id} />}
              {tab === 'timeline' && <PlayerTimeline userId={user.id} />}
            </div>
          )}
        </Card>
      </div>
      <ConfirmationDialog open={Boolean(confirm)} danger={confirm === 'block'} withReason busy={busy}
        title={confirm === 'block' ? 'Ban player' : 'Unban player'} confirmLabel={confirm === 'block' ? 'Ban' : 'Unban'}
        message={`Are you sure you want to ${confirm === 'block' ? 'ban' : 'unban'} ${user?.username}? This is recorded in the audit log.`}
        onConfirm={run} onCancel={() => setConfirm(null)} />
    </>
  );
}
