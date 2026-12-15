import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders, adminState } from './testUtils';
import { createAppStore } from '../store/store';

vi.mock('../api/adminAuthApi', () => ({
  adminAuthApi: {
    login: vi.fn(),
    logout: vi.fn().mockResolvedValue({}),
  },
}));
vi.mock('../api/dashboardApi', () => ({
  dashboardApi: {
    stats: vi.fn().mockResolvedValue({ data: { onlinePlayers: 5, totalUsers: 120, registrations: { daily: 2, weekly: 4, monthly: 9 } } }),
    charts: vi.fn().mockResolvedValue({ data: { labels: ['2026-12-01'], registrations: [1], games: [0], robotActions: [0] } }),
    recent: vi.fn().mockResolvedValue({ data: { users: [], games: [], activity: [] } }),
  },
}));
vi.mock('../api/historyApi', () => ({
  historyApi: {
    insights: vi.fn().mockResolvedValue({ data: { topPlayers: [{ userId: 'u9', username: 'ace', displayName: 'Ace', level: 3, gamesPlayed: 4, gamesWon: 3, winRate: 75 }], coins: { inCirculation: 1200, totalEarned: 2000, totalSpent: 800, wallets: 5 } } }),
    health: vi.fn().mockResolvedValue({ data: { status: 'ok', db: 'up', uptime: 3700 } }),
  },
}));
vi.mock('../api/gamesApi', () => ({
  gamesApi: { list: vi.fn(), active: vi.fn().mockResolvedValue({ data: [] }), get: vi.fn() },
}));
vi.mock('../api/usersApi', () => ({
  usersApi: {
    list: vi.fn(), get: vi.fn(), update: vi.fn(), sub: vi.fn(),
    action: vi.fn().mockResolvedValue({ data: {} }),
  },
}));
vi.mock('../api/robotApi', () => ({
  robotApi: {
    getConfig: vi.fn().mockResolvedValue({ data: { config: { enabled: true, waitSeconds: 30, defaultDifficulty: 'HARD', names: ['Bot A'] }, profiles: [{ id: 'p1', name: 'Bot A', avatar: 'robot-1', difficulty: 'EASY', enabled: true }] } }),
    avatars: vi.fn().mockResolvedValue({ data: { avatars: Array.from({ length: 12 }, (_, i) => `robot-${i + 1}`) } }),
    createProfile: vi.fn().mockResolvedValue({ data: { id: 'p2', name: 'Bot New', avatar: 'robot-2', difficulty: 'MEDIUM', enabled: true } }),
    updateProfile: vi.fn().mockImplementation((id, patch) => Promise.resolve({ data: { id, name: 'Bot A', avatar: 'robot-1', difficulty: 'EASY', enabled: true, ...patch } })),
    deleteProfile: vi.fn().mockResolvedValue({ data: { id: 'p1', deleted: true, disabled: false, profile: null } }),
    updateConfig: vi.fn().mockResolvedValue({ data: {} }),
    activity: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

import { adminAuthApi } from '../api/adminAuthApi';
import { usersApi } from '../api/usersApi';
import { robotApi } from '../api/robotApi';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import Robots from '../pages/Robots';
import ProtectedRoute from '../components/ProtectedRoute';
import Can from '../components/Can';
import { dashboardUpdated } from '../features/dashboard/dashboardSlice';
import { onlinePlayersUpdated } from '../features/socket/adminSocketSlice';
import { fetchUsers, userAction } from '../features/users/usersSlice';
import { robotStatusUpdated, saveRobotConfig } from '../features/robot/robotSlice';
import { selectIsAuthenticated } from '../features/adminAuth/adminAuthSlice';

beforeEach(() => vi.clearAllMocks());

describe('admin login', () => {
  it('signs in and stores the session', async () => {
    adminAuthApi.login.mockResolvedValue({
      data: { admin: { id: 'a1', email: 'admin@29cards.local', role: 'SUPER_ADMIN' }, accessToken: 'A', refreshToken: 'R', permissions: [] },
    });
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>HOME</div>} />
      </Routes>,
      { route: '/login' }
    );
    await userEvent.type(screen.getByLabelText('Email'), 'admin@29cards.local');
    await userEvent.type(screen.getByLabelText('Password'), 'Admin@12345');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(screen.getByText('HOME')).toBeInTheDocument());
    expect(adminAuthApi.login).toHaveBeenCalledWith('admin@29cards.local', 'Admin@12345');
    expect(selectIsAuthenticated(store.getState())).toBe(true);
    expect(JSON.parse(localStorage.getItem('admin29.session')).accessToken).toBe('A');
  });

  it('shows an error on bad credentials', async () => {
    adminAuthApi.login.mockRejectedValue(new Error('Invalid credentials'));
    renderWithProviders(<Login />, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'x@y.com');
    await userEvent.type(screen.getByLabelText('Password'), 'bad');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
  });
});

describe('protected route', () => {
  const tree = (
    <Routes>
      <Route path="/login" element={<div>LOGIN PAGE</div>} />
      <Route path="/secret" element={<ProtectedRoute permission="audit.view"><div>SECRET</div></ProtectedRoute>} />
    </Routes>
  );
  it('redirects anonymous users to /login', () => {
    renderWithProviders(tree, { route: '/secret' });
    expect(screen.getByText('LOGIN PAGE')).toBeInTheDocument();
  });
  it('denies authenticated users lacking the permission', () => {
    renderWithProviders(tree, { route: '/secret', auth: adminState('SUPPORT', ['users.view']) });
    expect(screen.getByRole('alert')).toHaveTextContent('Access denied');
  });
  it('renders for users holding the permission', () => {
    renderWithProviders(tree, { route: '/secret', auth: adminState('AUDITOR', ['audit.view']) });
    expect(screen.getByText('SECRET')).toBeInTheDocument();
  });
});

describe('dashboard live updates', () => {
  it('reflects socket actions in the stat cards', async () => {
    const { store } = renderWithProviders(<Dashboard />, { auth: adminState('SUPER_ADMIN') });
    await waitFor(() => expect(screen.getByTestId('stat-Online Users')).toHaveTextContent('5'));
    act(() => {
      store.dispatch(dashboardUpdated({ totalUsers: 777, activeGames: 3 }));
    });
    expect(screen.getByTestId('stat-Total Users')).toHaveTextContent('777');
    expect(screen.getByTestId('stat-Active Games')).toHaveTextContent('3');
    act(() => {
      store.dispatch(onlinePlayersUpdated({ count: 42 }));
    });
    expect(screen.getByTestId('stat-Online Users')).toHaveTextContent('42');
  });
});

describe('permission gating', () => {
  const ui = (
    <Can permission="users.block" fallback={<span>no access</span>}>
      <button>Block user</button>
    </Can>
  );
  it('hides content without permission', () => {
    renderWithProviders(ui, { auth: adminState('SUPPORT', ['users.view']) });
    expect(screen.queryByText('Block user')).toBeNull();
    expect(screen.getByText('no access')).toBeInTheDocument();
  });
  it('shows content with permission, and SUPER_ADMIN always passes', () => {
    renderWithProviders(ui, { auth: adminState('MODERATOR', ['users.block']) });
    expect(screen.getByText('Block user')).toBeInTheDocument();
    renderWithProviders(ui, { auth: adminState('SUPER_ADMIN', []) });
    expect(screen.getAllByText('Block user')).toHaveLength(2);
  });
});

describe('users slice', () => {
  it('loads a page of users with meta and applies actions', async () => {
    usersApi.list.mockResolvedValue({ data: [{ id: 'u1', username: 'ann', status: 'ACTIVE' }], meta: { page: 1, limit: 10, total: 1 } });
    const store = createAppStore();
    await store.dispatch(fetchUsers({ search: 'ann', page: 1 }));
    expect(usersApi.list).toHaveBeenCalledWith({ search: 'ann', page: 1 });
    expect(store.getState().users.items).toHaveLength(1);
    expect(store.getState().users.meta.total).toBe(1);
    await store.dispatch(userAction({ id: 'u1', action: 'block', body: { reason: 'abuse' } }));
    expect(usersApi.action).toHaveBeenCalledWith('u1', 'block', { reason: 'abuse' });
    expect(store.getState().users.items[0].status).toBe('BLOCKED');
  });
  it('stores the error on failure', async () => {
    usersApi.list.mockRejectedValue(new Error('boom'));
    const store = createAppStore();
    await store.dispatch(fetchUsers({}));
    expect(store.getState().users.status).toBe('failed');
    expect(store.getState().users.error).toBe('boom');
  });
});

describe('robot config', () => {
  it('loads config, saves edits and applies live status', async () => {
    const { store } = renderWithProviders(<Robots />, { auth: adminState('SUPER_ADMIN') });
    await waitFor(() => expect(screen.getByLabelText('Name for Bot A')).toHaveValue('Bot A'));
    expect(screen.getByLabelText('Wait before robots join (sec)')).toHaveValue(30);
    expect(screen.getByLabelText('Difficulty')).toHaveValue('HARD');
    await userEvent.selectOptions(screen.getByLabelText('Difficulty'), 'EXPERT');
    await userEvent.click(screen.getByRole('button', { name: /save configuration/i }));
    await waitFor(() => expect(robotApi.updateConfig).toHaveBeenCalled());
    expect(robotApi.updateConfig.mock.calls[0][0]).toMatchObject({ defaultDifficulty: 'EXPERT', waitSeconds: 30 });
    act(() => {
      store.dispatch(robotStatusUpdated({ enabled: false }));
    });
    expect(store.getState().robot.config.enabled).toBe(false);
  });
  it('slice merges saved config', async () => {
    const store = createAppStore();
    await store.dispatch(saveRobotConfig({ waitSeconds: 2 }));
    expect(store.getState().robot.config.waitSeconds).toBe(2);
  });
});
