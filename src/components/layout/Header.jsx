import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars, faBell, faRightFromBracket, faChevronDown, faMagnifyingGlass, faDoorOpen, faGamepad, faRobot, faGauge, faTrash, faCheckDouble,
} from '@fortawesome/free-solid-svg-icons';
import { logoutAdmin, selectCan } from '../../features/adminAuth/adminAuthSlice';
import { markAllRead, clearNotifications } from '../../features/notifications/notificationsSlice';
import { usersApi } from '../../api/usersApi';
import { roomsApi } from '../../api/roomsApi';
import { gamesApi } from '../../api/gamesApi';
import { unwrapList } from '../../utils/helpers';
import { Avatar, Breadcrumb, Dropdown, MenuItem } from '../ui';
import { describeLocation } from './navConfig';

const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return `${Math.floor(s / 3600)} h ago`;
};
const KIND_ICON = { dashboard: faGauge, rooms: faDoorOpen, games: faGamepad, robots: faRobot };

export function NotificationDropdown() {
  const dispatch = useDispatch();
  const { items, unread } = useSelector((s) => s.notifications);
  return (
    <Dropdown wide label="Notifications" trigger={({ toggle, open }) => (
      <button type="button" className="icon-btn" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <FontAwesomeIcon icon={faBell} />
        {unread > 0 && <span className="badge-dot" data-testid="notification-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
    )}>
      <div className="menu-head card-actions" style={{ justifyContent: 'space-between' }}>
        <strong>Live activity</strong>
        <span className="card-actions">
          <button type="button" className="btn btn-link" onClick={() => dispatch(markAllRead())} disabled={!unread}><FontAwesomeIcon icon={faCheckDouble} /> Mark read</button>
          <button type="button" className="btn btn-link" onClick={() => dispatch(clearNotifications())} disabled={!items.length} aria-label="Clear notifications"><FontAwesomeIcon icon={faTrash} /></button>
        </span>
      </div>
      <div className="menu-sep" />
      {items.length === 0 ? (
        <p className="muted center" style={{ padding: 16 }}>No live activity yet. Room, game and robot events appear here as they happen.</p>
      ) : (
        <ul className="notif-list">
          {items.map((n) => (
            <li key={n.id} className={n.read ? '' : 'unread'}>
              <span className="notif-icon"><FontAwesomeIcon icon={KIND_ICON[n.kind] || faBell} /></span>
              <div><strong>{n.title}</strong><small>{n.detail}</small><small>{ago(n.at)}</small></div>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  );
}

export function ProfileDropdown() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const admin = useSelector((s) => s.adminAuth.admin);
  const connected = useSelector((s) => s.adminSocket.connected);
  const name = admin?.name || admin?.username || admin?.email || 'Admin';
  const logout = async () => {
    await dispatch(logoutAdmin());
    navigate('/login');
  };
  return (
    <Dropdown label="Account" trigger={({ toggle, open }) => (
      <button type="button" className="profile-btn" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <Avatar name={name} online={connected} />
        <span className="who"><strong>{name}</strong><small>{admin?.role}</small></span>
        <FontAwesomeIcon icon={faChevronDown} className="muted" />
      </button>
    )}>
      <div className="menu-head">
        <strong>{name}</strong>
        <div className="muted">{admin?.email}</div>
        <div className="muted">{admin?.role}</div>
      </div>
      <div className="menu-head">
        <span className={`badge ${connected ? 'badge-success' : 'badge-neutral'}`} data-testid="connection-state">{connected ? 'Online' : 'Offline'}</span>
        <small className="muted"> {connected ? 'Live updates connected' : 'Realtime connection down'}</small>
      </div>
      <div className="menu-sep" />
      <MenuItem icon={faRightFromBracket} danger onClick={logout}>Logout</MenuItem>
    </Dropdown>
  );
}

/** Global search: Enter opens Users filtered by the term; results come from the existing users, rooms and games list APIs. */
export function GlobalSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const canUsers = useSelector((s) => selectCan(s, 'users.view'));
  const canRooms = useSelector((s) => selectCan(s, 'rooms.view'));
  const canGames = useSelector((s) => selectCan(s, 'games.view'));

  useEffect(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) { setResults(null); return undefined; }
    let alive = true;
    const t = setTimeout(async () => {
      const safe = (p) => p.then((r) => unwrapList(r).items).catch(() => []);
      const [users, rooms, games] = await Promise.all([
        canUsers ? safe(usersApi.list({ search: term, limit: 5 })) : [],
        canRooms ? safe(roomsApi.list({ limit: 50 })) : [],
        canGames ? safe(gamesApi.active()) : [],
      ]);
      if (!alive) return;
      setResults({
        users: users.slice(0, 5),
        rooms: rooms.filter((r) => `${r.name || ''} ${r.code || ''}`.toLowerCase().includes(term)).slice(0, 5),
        games: games.filter((g) => `${g.id || ''} ${g.roomName || ''}`.toLowerCase().includes(term)).slice(0, 5),
      });
    }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [q, canUsers, canRooms, canGames]);

  const go = (to) => { setQ(''); setResults(null); navigate(to); };
  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (term && canUsers) go(`/users?search=${encodeURIComponent(term)}`);
  };
  const total = results ? results.users.length + results.rooms.length + results.games.length : 0;
  return (
    <form className="global-search" role="search" onSubmit={submit}>
      <div className="search-bar">
        <FontAwesomeIcon icon={faMagnifyingGlass} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users, rooms, games" aria-label="Global search" />
      </div>
      {results && (
        <div className="search-results" role="listbox" aria-label="Search results">
          {total === 0 && <p className="muted center" style={{ padding: 12 }}>No matches</p>}
          {results.users.length > 0 && <h5>Users</h5>}
          {results.users.map((u) => <MenuLink key={u.id} onClick={() => go(`/users/${u.id}`)}>{u.username} <small className="muted">{u.email}</small></MenuLink>)}
          {results.rooms.length > 0 && <h5>Rooms</h5>}
          {results.rooms.map((r) => <MenuLink key={r.id} onClick={() => go(`/rooms/${r.id}`)}>{r.name} <small className="muted">{r.code}</small></MenuLink>)}
          {results.games.length > 0 && <h5>Live games</h5>}
          {results.games.map((g) => <MenuLink key={g.id} onClick={() => go(`/games/${g.id}`)}>{String(g.id).slice(0, 8)} <small className="muted">{g.roomName || g.phase}</small></MenuLink>)}
        </div>
      )}
    </form>
  );
}

function MenuLink({ onClick, children }) {
  return <button type="button" role="option" aria-selected="false" className="menu-item" onClick={onClick}>{children}</button>;
}

export default function Header({ onOpenMenu }) {
  const { pathname, search } = useLocation();
  const { title, crumbs } = describeLocation(pathname, search);
  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onOpenMenu} aria-label="Open menu"><FontAwesomeIcon icon={faBars} /></button>
      <div className="titles">
        <Breadcrumb items={crumbs} />
        <h1>{title}</h1>
      </div>
      <GlobalSearch />
      <NotificationDropdown />
      <ProfileDropdown />
    </header>
  );
}
