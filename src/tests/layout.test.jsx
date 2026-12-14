import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/adminAuthApi', () => ({
  adminAuthApi: { login: vi.fn(), logout: vi.fn().mockResolvedValue({}) },
}));

import { adminAuthApi } from '../api/adminAuthApi';
import AdminLayout, { SIDEBAR_KEY } from '../components/layout/AdminLayout';
import { roomStatusUpdated } from '../features/rooms/roomsSlice';
import { socketConnected } from '../features/socket/adminSocketSlice';

const tree = (
  <Routes>
    <Route path="/login" element={<div>LOGIN PAGE</div>} />
    <Route element={<AdminLayout />}>
      <Route index element={<div>DASH</div>} />
      <Route path="settings" element={<div>SETTINGS</div>} />
      <Route path="*" element={<div>OTHER</div>} />
    </Route>
  </Routes>
);

beforeEach(() => vi.clearAllMocks());

describe('Sidebar', () => {
  it('only lists navigation the admin may open', () => {
    renderWithProviders(tree, { auth: adminState('SUPPORT', ['dashboard.view', 'users.view']) });
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav).toHaveTextContent('Dashboard');
    expect(nav).toHaveTextContent('Users');
    expect(nav).not.toHaveTextContent('Settings');
    expect(nav).not.toHaveTextContent('Audit Logs');
    expect(screen.getByText('29 Cards Admin')).toBeInTheDocument();
  });

  it('shows every item and a submenu for SUPER_ADMIN', async () => {
    renderWithProviders(tree, { auth: adminState('SUPER_ADMIN'), route: '/settings' });
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    for (const label of ['Dashboard', 'Users', 'Rooms', 'Live Games', 'Reports', 'Robots', 'Roles & Permissions', 'Achievements', 'Store', 'Settings', 'Audit Logs']) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getByRole('link', { name: 'Notifications' })).toHaveAttribute('href', '/settings?section=notifications');
    await userEvent.click(screen.getByRole('link', { name: 'Reports' }));
  });

  it('collapses to the icon rail and persists the choice', async () => {
    const { unmount } = renderWithProviders(tree, { auth: adminState('SUPER_ADMIN') });
    const shell = screen.getByTestId('admin-shell');
    expect(shell).not.toHaveClass('collapsed');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(shell).toHaveClass('collapsed');
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('true');
    unmount();
    renderWithProviders(tree, { auth: adminState('SUPER_ADMIN') });
    expect(screen.getByTestId('admin-shell')).toHaveClass('collapsed');
    await userEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(localStorage.getItem(SIDEBAR_KEY)).toBe('false');
  });

  it('opens as a drawer from the menu button and closes on overlay, link and Escape', async () => {
    renderWithProviders(tree, { auth: adminState('SUPER_ADMIN') });
    const sidebar = screen.getByTestId('sidebar');
    expect(sidebar).not.toHaveClass('open');
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(sidebar).toHaveClass('open');
    await userEvent.click(screen.getByTestId('scrim'));
    expect(sidebar).not.toHaveClass('open');
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    await userEvent.keyboard('{Escape}');
    expect(sidebar).not.toHaveClass('open');
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    await userEvent.click(screen.getByRole('link', { name: 'Users' }));
    expect(sidebar).not.toHaveClass('open');
  });
});

describe('Header', () => {
  it('shows the profile menu with role and connection state, then logs out', async () => {
    const { store } = renderWithProviders(tree, { auth: adminState('SUPER_ADMIN') });
    await userEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(screen.getByTestId('connection-state')).toHaveTextContent('Offline');
    act(() => { store.dispatch(socketConnected()); });
    expect(screen.getByTestId('connection-state')).toHaveTextContent('Online');
    await userEvent.click(screen.getByRole('menuitem', { name: /logout/i }));
    await waitFor(() => expect(adminAuthApi.logout).toHaveBeenCalled());
    expect(await screen.findByText('LOGIN PAGE')).toBeInTheDocument();
  });

  it('collects live socket events in the notification dropdown with an unread badge', async () => {
    const { store } = renderWithProviders(tree, { auth: adminState('SUPER_ADMIN') });
    expect(screen.queryByTestId('notification-badge')).toBeNull();
    act(() => { store.dispatch(roomStatusUpdated({ id: 'r1', name: 'Table One', status: 'PLAYING' })); });
    // the rooms slice only patches known rooms, the feed reacts to the action itself
    expect(screen.getByTestId('notification-badge')).toHaveTextContent('1');
    await userEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    expect(screen.getByText('Room Table One')).toBeInTheDocument();
    expect(screen.getByText('Status: PLAYING')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /mark read/i }));
    expect(screen.queryByTestId('notification-badge')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Clear notifications' }));
    expect(screen.getByText(/No live activity yet/)).toBeInTheDocument();
  });

  it('shows the page title and breadcrumb', () => {
    renderWithProviders(tree, { auth: adminState('SUPER_ADMIN'), route: '/settings' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Home');
  });
});
