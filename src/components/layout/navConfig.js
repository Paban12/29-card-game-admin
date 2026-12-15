import {
  faGauge, faUsers, faDoorOpen, faGamepad, faChartLine, faRobot, faUserShield, faGear, faClipboardList, faMedal, faBagShopping,
  faClockRotateLeft, faCoins, faCartShopping, faMagnifyingGlassChart, faBullhorn, faFileExport, faMicrochip, faIdBadge,
} from '@fortawesome/free-solid-svg-icons';

export const REPORT_TYPES = ['daily', 'weekly', 'monthly', 'users', 'rooms', 'games', 'robots'];
export const SETTINGS_SECTIONS = [
  { key: 'general', label: 'General' },
  { key: 'game', label: 'Game' },
  { key: 'rewards', label: 'Rewards' },
  { key: 'match', label: 'Match' },
  { key: 'robots', label: 'Robots' },
  { key: 'notifications', label: 'Notifications' },
];

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Sidebar navigation. `children` render as a submenu; each item is shown only when the admin holds `permission`. */
export const NAV = [
  { to: '/', label: 'Dashboard', icon: faGauge, permission: 'dashboard.view', end: true },
  { to: '/users', label: 'Users', icon: faUsers, permission: 'users.view' },
  { to: '/rooms', label: 'Rooms', icon: faDoorOpen, permission: 'rooms.view' },
  { to: '/games', label: 'Live Games', icon: faGamepad, permission: 'games.view' },
  {
    to: '/reports', label: 'Reports', icon: faChartLine, permission: 'reports.view',
    children: REPORT_TYPES.map((t) => ({ to: `/reports?type=${t}`, label: cap(t) })),
  },
  { to: '/robots', label: 'Robots', icon: faRobot, permission: 'robots.manage' },
  { to: '/staff', label: 'Staff', icon: faIdBadge, permission: 'staff.view' },
  { to: '/roles', label: 'Roles & Permissions', icon: faUserShield, permission: 'roles.manage' },
  { to: '/achievements', label: 'Achievements', icon: faMedal, permission: 'settings.edit' },
  { to: '/store', label: 'Store', icon: faBagShopping, permission: 'settings.edit' },
  {
    to: '/settings', label: 'Settings', icon: faGear, permission: 'settings.view',
    children: SETTINGS_SECTIONS.map((s) => ({ to: `/settings?section=${s.key}`, label: s.label })),
  },
  { to: '/broadcast', label: 'Broadcast', icon: faBullhorn, permission: 'broadcast.view' },
  { to: '/export', label: 'Data export', icon: faFileExport, permission: 'reports.export' },
  { to: '/audit-logs', label: 'Audit Logs', icon: faClipboardList, permission: 'audit.view' },
];

const TITLES = {
  '': 'Dashboard', users: 'Users', rooms: 'Rooms', games: 'Live Games', reports: 'Reports', robots: 'Robots',
  roles: 'Roles & Permissions', achievements: 'Achievements', store: 'Store', settings: 'Settings', 'audit-logs': 'Audit Logs',
  players: 'Player lookup', 'game-history': 'Game history', 'coin-history': 'Coin history', purchases: 'Store purchases', 'robot-history': 'Robot actions',
  broadcast: 'Broadcast', export: 'Data export', staff: 'Staff',
};

/** Breadcrumb trail + page title for a location. */
export const describeLocation = (pathname, search = '') => {
  const [seg, id] = pathname.split('/').filter(Boolean);
  const section = TITLES[seg || ''] || 'Dashboard';
  const params = new URLSearchParams(search);
  const crumbs = [{ label: 'Home', to: '/' }];
  if (!seg) return { title: 'Dashboard', crumbs: [{ label: 'Home' }, { label: 'Dashboard' }] };
  let title = section;
  if (id) {
    crumbs.push({ label: section, to: `/${seg}` }, { label: 'Details' });
    title = `${section.replace(/s$/, '')} details`;
  } else if (seg === 'settings' && params.get('section')) {
    const s = SETTINGS_SECTIONS.find((x) => x.key === params.get('section'));
    crumbs.push({ label: section, to: '/settings' }, { label: s ? s.label : cap(params.get('section')) });
  } else if (seg === 'reports' && params.get('type')) {
    crumbs.push({ label: section, to: '/reports' }, { label: cap(params.get('type')) });
  } else crumbs.push({ label: section });
  return { title, crumbs };
};
