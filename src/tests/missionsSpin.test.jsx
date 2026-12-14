import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = { missionTemplates: vi.fn(), spinTable: vi.fn(), updateSpinReward: vi.fn() };
  return { rewardsAdminApi: api, default: api };
});

import rewardsAdminApi from '../api/rewardsAdminApi';
import MissionsSpinCard from '../components/MissionsSpinCard';

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.missionTemplates.mockResolvedValue({ data: [{ key: 'play_2_games', title: 'Play 2 games', description: 'Finish two matches', metric: 'GAMES_PLAYED', target: 2, rewardCoins: 60, active: true }] });
  rewardsAdminApi.spinTable.mockResolvedValue({ data: [{ key: 'coins_20', kind: 'COINS', amount: 20, weight: 30, active: true }, { key: 'coins_500', kind: 'COINS', amount: 500, weight: 10, active: true }] });
});

describe('missions + spin admin card', () => {
  it('lists templates and the spin table with chances, and saves an edited weight', async () => {
    rewardsAdminApi.updateSpinReward.mockResolvedValue({ data: { key: 'coins_500', kind: 'COINS', amount: 500, weight: 5, active: true } });
    renderWithProviders(<MissionsSpinCard />, { auth: adminState('ADMIN', ['settings.view', 'settings.edit']) });
    expect(await screen.findByText('Play 2 games')).toBeInTheDocument();
    expect(await screen.findByTestId('spin-row-coins_20')).toHaveTextContent('75%');
    const input = screen.getByLabelText('coins_500 weight');
    await userEvent.clear(input);
    await userEvent.type(input, '5');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(rewardsAdminApi.updateSpinReward).toHaveBeenCalledWith('coins_500', { weight: 5 }));
  });

  it('is read-only without settings.edit', async () => {
    renderWithProviders(<MissionsSpinCard />, { auth: adminState('MODERATOR', ['settings.view']) });
    await screen.findByTestId('spin-row-coins_20');
    expect(screen.queryByLabelText('coins_500 weight')).toBeNull();
  });
});
