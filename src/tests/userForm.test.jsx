import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/usersApi', () => ({
  usersApi: { list: vi.fn(), get: vi.fn(), update: vi.fn(), sub: vi.fn(), action: vi.fn() },
}));
vi.mock('../api/historyApi', () => ({ historyApi: { timeline: vi.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0 } }) } }));

import { toast } from 'react-toastify';
import { usersApi } from '../api/usersApi';
import UserDetail from '../components/UserDetail';

const user = { id: 'u1', username: 'ann', email: 'ann@x.com', mobile: '', status: 'ACTIVE', profile: { displayName: 'Ann' } };

beforeEach(() => {
  vi.clearAllMocks();
  usersApi.get.mockResolvedValue({ data: user });
});

describe('user edit form validation', () => {
  it('blocks a bad email and mobile, focuses the first bad field, then saves trimmed values', async () => {
    usersApi.update.mockResolvedValue({ data: { ...user, email: 'new@x.com' } });
    renderWithProviders(<UserDetail id="u1" />, { auth: adminState('SUPER_ADMIN') });
    const emailInput = await screen.findByLabelText('Email');
    await waitFor(() => expect(emailInput).toHaveValue('ann@x.com'));
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, 'nope');
    await userEvent.type(screen.getByLabelText('Mobile'), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/8 to 15 digits/, { selector: '.field-error' })).toBeInTheDocument();
    expect(emailInput).toHaveFocus();
    expect(usersApi.update).not.toHaveBeenCalled();
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, '  new@x.com  ');
    await userEvent.clear(screen.getByLabelText('Mobile'));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(usersApi.update).toHaveBeenCalledWith('u1', expect.objectContaining({ email: 'new@x.com' })));
    expect(toast.success).toHaveBeenCalledWith('User updated');
  });

  it('shows the player timeline tab', async () => {
    renderWithProviders(<UserDetail id="u1" />, { auth: adminState('SUPER_ADMIN') });
    await userEvent.click(await screen.findByRole('tab', { name: 'Timeline' }));
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
  });
});
