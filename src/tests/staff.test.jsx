import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';
import { NAV } from '../components/layout/navConfig';

vi.mock('../api/staffApi', () => {
  const api = { list: vi.fn(), matrix: vi.fn(), create: vi.fn(), update: vi.fn(), deactivate: vi.fn(), activate: vi.fn(), resetPassword: vi.fn() };
  return { staffApi: api, default: api };
});

import staffApi from '../api/staffApi';
import Staff from '../pages/Staff';

const members = [
  { id: 'a1', name: 'Owner', email: 'owner@x.com', status: 'ACTIVE', roleKey: 'SUPER_ADMIN', roleName: 'Super Admin', lastLoginAt: null, createdAt: '2026-12-01T00:00:00Z', isSelf: true },
  { id: 'm1', name: 'Mona Mod', email: 'mona@x.com', status: 'ACTIVE', roleKey: 'MODERATOR', roleName: 'Moderator', lastLoginAt: '2026-12-14T10:00:00Z', createdAt: '2026-12-02T00:00:00Z', isSelf: false },
  { id: 's1', name: 'Sam Support', email: 'sam@x.com', status: 'INACTIVE', roleKey: 'SUPPORT', roleName: 'Support', lastLoginAt: null, createdAt: '2026-12-03T00:00:00Z', isSelf: false },
];
const matrix = {
  levels: ['ADMIN', 'MODERATOR', 'SUPPORT'],
  permissions: [{ key: 'users.view', description: 'View users', group: 'users' }, { key: 'settings.edit', description: 'Edit settings', group: 'settings' }],
  roles: [
    { key: 'SUPER_ADMIN', name: 'Super Admin', permissions: ['users.view', 'settings.edit'] },
    { key: 'ADMIN', name: 'Admin', permissions: ['users.view', 'settings.edit'] },
    { key: 'MODERATOR', name: 'Moderator', permissions: ['users.view'] },
    { key: 'SUPPORT', name: 'Support', permissions: ['users.view'] },
  ],
};
const manager = adminState('ADMIN', ['staff.view', 'staff.manage']);
manager.admin = { ...manager.admin, id: 'a1' };

beforeEach(() => {
  vi.clearAllMocks();
  staffApi.list.mockResolvedValue({ data: members });
  staffApi.matrix.mockResolvedValue({ data: matrix });
});

describe('staff page', () => {
  it('lists staff with level, status and last login', async () => {
    renderWithProviders(<Staff />, { auth: manager });
    expect(await screen.findByText('Mona Mod')).toBeInTheDocument();
    expect(screen.getByText('Moderator')).toBeInTheDocument();
    expect(screen.getByText('INACTIVE')).toBeInTheDocument();
    expect(screen.getAllByText('Never').length).toBeGreaterThan(0);
  });

  it('validates a new account (email, strong password) before calling the server, then creates it', async () => {
    staffApi.create.mockResolvedValue({ data: {} });
    renderWithProviders(<Staff />, { auth: manager });
    await userEvent.click(await screen.findByRole('button', { name: /Add staff/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter the full name')).toBeInTheDocument();
    expect(screen.getByText('Enter an email address')).toBeInTheDocument();
    expect(screen.getByText('Set a password')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Full name'), 'Neo Admin');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'weakpass');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/Enter a valid email/)).toBeInTheDocument();
    expect(screen.getAllByText(/10\+ characters with an uppercase/).length).toBeGreaterThan(0);
    expect(staffApi.create).not.toHaveBeenCalled();
    const email = screen.getByLabelText('Email');
    await userEvent.clear(email); await userEvent.type(email, 'neo@x.com');
    const pw = screen.getByLabelText('Password');
    await userEvent.clear(pw); await userEvent.type(pw, 'Str0ng!Passw0rd');
    await userEvent.selectOptions(screen.getByLabelText('Level'), 'MODERATOR');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(staffApi.create).toHaveBeenCalledWith({ name: 'Neo Admin', email: 'neo@x.com', password: 'Str0ng!Passw0rd', roleKey: 'MODERATOR' }));
  });

  it('you cannot deactivate yourself or change your own level; others can be deactivated after a confirm', async () => {
    staffApi.deactivate.mockResolvedValue({ data: {} });
    renderWithProviders(<Staff />, { auth: manager });
    await screen.findByText('Mona Mod');
    const buttons = screen.getAllByRole('button', { name: 'Row actions' });
    await userEvent.click(buttons[0]); // owner = self
    const own = within(screen.getByRole('menu'));
    expect(own.queryByRole('menuitem', { name: 'Deactivate' })).toBeNull();
    await userEvent.click(own.getByRole('menuitem', { name: 'Edit' }));
    expect(screen.getByLabelText('Email')).toBeDisabled();
    expect(screen.getByText(/owner account/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Row actions' })[1]);
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Deactivate' }));
    await userEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(staffApi.deactivate).toHaveBeenCalledWith('m1'));
  });

  it('shows the permission matrix with ticks per level', async () => {
    renderWithProviders(<Staff />, { auth: manager });
    await userEvent.click(await screen.findByText('Permission matrix'));
    expect(await screen.findByTestId('permission-matrix')).toBeInTheDocument();
    expect(screen.getByTestId('cell-ADMIN-settings.edit')).toHaveAttribute('aria-label', 'Admin: allowed');
    expect(screen.getByTestId('cell-SUPPORT-settings.edit')).toHaveAttribute('aria-label', 'Support: not allowed');
  });

  it('read-only staff viewers get no add / row actions', async () => {
    renderWithProviders(<Staff />, { auth: adminState('MODERATOR', ['staff.view']) });
    await screen.findByText('Mona Mod');
    expect(screen.queryByRole('button', { name: /Add staff/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Row actions' })).toBeNull();
  });
});

describe('navigation by permission', () => {
  const visible = (perms) => NAV.filter((n) => perms.includes(n.permission)).map((n) => n.label);
  it('Support does not see Staff, Settings, Broadcast, Store or Roles', () => {
    const v = visible(['dashboard.view', 'users.view', 'rooms.view', 'games.view', 'reports.view']);
    ['Staff', 'Settings', 'Broadcast', 'Store', 'Roles & Permissions'].forEach((l) => expect(v).not.toContain(l));
    expect(v).toEqual(expect.arrayContaining(['Dashboard', 'Users', 'Rooms', 'Live Games']));
  });
  it('Moderator sees Broadcast (read) but not Staff', () => {
    const v = visible(['dashboard.view', 'users.view', 'broadcast.view', 'audit.view']);
    expect(v).toContain('Broadcast');
    expect(v).not.toContain('Staff');
    expect(v).toContain('Audit Logs');
  });
});
