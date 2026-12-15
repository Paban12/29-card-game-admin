import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = {
    missionTemplates: vi.fn(), createMissionTemplate: vi.fn(), updateMissionTemplate: vi.fn(), deleteMissionTemplate: vi.fn(), reorderMissionTemplates: vi.fn(),
  };
  return { rewardsAdminApi: api, default: api };
});

import rewardsAdminApi from '../api/rewardsAdminApi';
import MissionTemplates from '../components/MissionTemplates';

const T = (key, over = {}) => ({
  key, title: `Mission ${key}`, description: 'Do it', metric: 'GAMES_WON', target: 1, rewardCoins: 100, xpReward: 20, difficulty: 'EASY', active: true,
  startDate: null, endDate: null, assigned: 10, completed: 4, claimed: 3, ...over,
});
const auth = adminState('ADMIN', ['settings.view', 'settings.edit']);

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.missionTemplates.mockResolvedValue({ data: [T('a'), T('b')] });
});

describe('mission templates admin', () => {
  it('shows completion counts per template', async () => {
    renderWithProviders(<MissionTemplates />, { auth });
    const row = await screen.findByTestId('mission-row-a');
    expect(row).toHaveTextContent('4');
    expect(row).toHaveTextContent('of 10');
    expect(row).toHaveTextContent('+20 XP');
  });

  it('validates the form before calling the server', async () => {
    renderWithProviders(<MissionTemplates />, { auth });
    await userEvent.click(await screen.findByRole('button', { name: /New mission/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create mission' }));
    expect(await screen.findByText('Give the mission a title')).toBeInTheDocument();
    expect(screen.getByText('Describe what the player must do')).toBeInTheDocument();
    expect(rewardsAdminApi.createMissionTemplate).not.toHaveBeenCalled();
    const target = screen.getByLabelText('Target count');
    await userEvent.clear(target); await userEvent.type(target, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Create mission' }));
    expect(await screen.findByText('Target must be at least 1')).toBeInTheDocument();
  });

  it('creates a mission with the typed values and an end date that must not precede the start', async () => {
    rewardsAdminApi.createMissionTemplate.mockResolvedValue({ data: T('c') });
    renderWithProviders(<MissionTemplates />, { auth });
    await userEvent.click(await screen.findByRole('button', { name: /New mission/ }));
    await userEvent.type(screen.getByLabelText('Title'), 'Round master');
    await userEvent.type(screen.getByLabelText('Description'), 'Win three rounds');
    await userEvent.selectOptions(screen.getByLabelText('What is counted'), 'ROUNDS_WON');
    const target = screen.getByLabelText('Target count');
    await userEvent.clear(target); await userEvent.type(target, '3');
    await userEvent.type(screen.getByLabelText('Starts on (optional)'), '2026-12-20');
    await userEvent.type(screen.getByLabelText('Ends on (optional)'), '2026-12-10');
    await userEvent.click(screen.getByRole('button', { name: 'Create mission' }));
    expect(await screen.findByText('Must be on or after the start date')).toBeInTheDocument();
    const end = screen.getByLabelText('Ends on (optional)');
    await userEvent.clear(end); await userEvent.type(end, '2026-12-31');
    await userEvent.click(screen.getByRole('button', { name: 'Create mission' }));
    await waitFor(() => expect(rewardsAdminApi.createMissionTemplate).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Round master', metric: 'ROUNDS_WON', target: 3, startDate: '2026-12-20', endDate: '2026-12-31', difficulty: 'EASY',
    })));
  });

  it('reorders, disables and deletes', async () => {
    rewardsAdminApi.reorderMissionTemplates.mockResolvedValue({});
    rewardsAdminApi.updateMissionTemplate.mockResolvedValue({});
    rewardsAdminApi.deleteMissionTemplate.mockResolvedValue({});
    renderWithProviders(<MissionTemplates />, { auth });
    await screen.findByTestId('mission-row-a');
    await userEvent.click(screen.getByRole('button', { name: 'Move Mission a down' }));
    await waitFor(() => expect(rewardsAdminApi.reorderMissionTemplates).toHaveBeenCalledWith(['b', 'a']));
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Mission b' }));
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Disable' }));
    await waitFor(() => expect(rewardsAdminApi.updateMissionTemplate).toHaveBeenCalledWith('b', { active: false }));
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Mission b' }));
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(rewardsAdminApi.deleteMissionTemplate).toHaveBeenCalledWith('b'));
  });

  it('is read-only without settings.edit', async () => {
    renderWithProviders(<MissionTemplates />, { auth: adminState('SUPPORT', ['settings.view']) });
    await screen.findByTestId('mission-row-a');
    expect(screen.queryByRole('button', { name: /New mission/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Actions for/ })).toBeNull();
  });
});
