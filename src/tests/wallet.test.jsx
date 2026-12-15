import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = { wallet: vi.fn(), adjust: vi.fn(), achievements: vi.fn(), updateAchievement: vi.fn(), themes: vi.fn() };
  return { rewardsAdminApi: api, default: api };
});

import { toast } from 'react-toastify';
import { rewardsAdminApi } from '../api/rewardsAdminApi';
import UserWallet from '../components/UserWallet';
import Achievements from '../pages/Achievements';

const wallet = () => ({
  data: {
    balance: 500, totalEarned: 500, totalSpent: 0, level: { level: 2 },
    transactions: [{ id: 't1', amount: 500, type: 'SIGNUP_BONUS', balanceAfter: 500, createdAt: '2030-01-01T00:00:00Z', note: 'Welcome bonus' }],
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.wallet.mockResolvedValue(wallet());
});

describe('admin wallet adjust form', () => {
  it('hides the form without wallet.adjust', async () => {
    renderWithProviders(<UserWallet id="u1" />, { auth: adminState('SUPPORT', ['users.view']) });
    expect(await screen.findByTestId('wallet-balance')).toHaveTextContent('500');
    expect(screen.queryByRole('form', { name: /adjust coins/i })).toBeNull();
    expect(screen.getByText('SIGNUP_BONUS')).toBeInTheDocument();
  });

  it('validates, submits amount and reason, and updates the balance', async () => {
    rewardsAdminApi.adjust.mockResolvedValue({ data: { balance: 750, delta: 250, transaction: { id: 't2', amount: 250, type: 'ADMIN_ADJUST', balanceAfter: 750, createdAt: '2030-01-02T00:00:00Z', note: 'Goodwill' } } });
    renderWithProviders(<UserWallet id="u1" />, { auth: adminState('ADMIN', ['users.view', 'wallet.adjust']) });
    await screen.findByTestId('wallet-balance');
    const submit = screen.getByRole('button', { name: /adjust coins/i });
    await userEvent.click(submit);
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/enter an amount/i);
    expect(screen.getByLabelText('Amount')).toHaveFocus();
    expect(rewardsAdminApi.adjust).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Amount'), '250');
    await userEvent.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent(/reason is required/i);
    await userEvent.type(screen.getByLabelText('Reason'), 'Goodwill');
    await userEvent.click(submit);
    await waitFor(() => expect(rewardsAdminApi.adjust).toHaveBeenCalledWith('u1', { amount: 250, reason: 'Goodwill' }));
    await waitFor(() => expect(screen.getByTestId('wallet-balance')).toHaveTextContent('750'));
    expect(toast.success).toHaveBeenCalled();
    expect(screen.getByText('ADMIN_ADJUST')).toBeInTheDocument();
    expect(screen.getByLabelText('Amount')).toHaveValue(null);
  });
});

describe('admin achievements page', () => {
  it('edits reward and saves', async () => {
    rewardsAdminApi.achievements.mockResolvedValue({ data: [{ key: 'first_win', title: 'First Win', description: 'Win a match', category: 'WINS', target: 1, rewardCoins: 100, rewardXp: 40, active: true }] });
    rewardsAdminApi.updateAchievement.mockResolvedValue({ data: { key: 'first_win', title: 'First Win', description: 'Win a match', category: 'WINS', target: 1, rewardCoins: 150, rewardXp: 40, active: true } });
    renderWithProviders(<Achievements />, { auth: adminState('ADMIN', ['settings.edit']) });
    const coins = await screen.findByLabelText('first_win coins');
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await userEvent.clear(coins);
    await userEvent.type(coins, '150');
    await userEvent.click(save);
    await waitFor(() => expect(rewardsAdminApi.updateAchievement).toHaveBeenCalledWith('first_win', expect.objectContaining({ rewardCoins: 150, active: true })));
  });
});
