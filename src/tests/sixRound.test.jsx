import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders, adminState } from './testUtils';
import Games, { GameDetail } from '../pages/Games';
import Settings from '../pages/Settings';

vi.mock('../api/gamesApi', () => ({
  gamesApi: { list: vi.fn(), active: vi.fn(), get: vi.fn() },
}));
vi.mock('../api/settingsApi', () => ({
  settingsApi: {
    get: vi.fn(),
    update: vi.fn(),
    ruleProfiles: vi.fn(),
    updateRuleProfiles: vi.fn(),
  },
}));

import { gamesApi } from '../api/gamesApi';
import { settingsApi } from '../api/settingsApi';

const detail = {
  id: 'game-1234567890',
  phase: 'GAME_PLAYING',
  status: 'PLAYING',
  round: 3,
  multiplier: 2,
  matchScore: { A: 2, B: -2 },
  players: [],
  rounds: [
    { round: 1, dealerSeat: 0, status: 'COMPLETED', contractAmount: 17, contractTeam: 'B', multiplier: 1, success: true, gamePointsDelta: { A: -1, B: 1 } },
    { round: 2, dealerSeat: 1, status: 'COMPLETED', contractAmount: 20, contractTeam: 'A', multiplier: 2, success: true, gamePointsDelta: { A: 2, B: -2 } },
  ],
  roundResults: [
    { round: 1, declarerTeam: 'B', bid: 17, success: true, multiplier: 1, gamePointsDelta: { A: -1, B: 1 }, matchScore: { A: -1, B: 1 } },
    { round: 2, declarerTeam: 'A', bid: 20, success: true, multiplier: 2, gamePointsDelta: { A: 2, B: -2 }, matchScore: { A: 1, B: -1 } },
  ],
  doubleHistory: [{ round: 2, state: 'DOUBLED', multiplier: 2, by: 1, at: '2026-12-12T10:00:00Z' }],
};

const auth = adminState('SUPER_ADMIN', ['games.view', 'settings.view', 'settings.edit']);

beforeEach(() => vi.clearAllMocks());

describe('admin live games (6 rounds)', () => {
  it('list shows round, multiplier and cumulative match score', async () => {
    gamesApi.active.mockResolvedValue({ data: [{ id: 'g1abcdefgh', phase: 'BIDDING', round: 4, totalRounds: 6, multiplier: 4, matchScore: { A: 3, B: -3 }, players: [] }] });
    renderWithProviders(<Games />, { auth });
    expect(await screen.findByText('Round 4/6')).toBeInTheDocument();
    expect(screen.getByText('x4')).toBeInTheDocument();
    expect(screen.getByText('A 3 - B -3')).toBeInTheDocument();
  });

  it('detail shows round, multiplier, match score, round table and double history', async () => {
    gamesApi.get.mockResolvedValue({ data: detail });
    renderWithProviders(
      <Routes><Route path="/games/:id" element={<GameDetail />} /></Routes>,
      { auth, route: '/games/game-1234567890' },
    );
    expect(await screen.findByTestId('detail-round')).toHaveTextContent('Round 3/6');
    expect(screen.getByTestId('detail-match')).toHaveTextContent('A 2 - B -2');
    expect(screen.getByText('x2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Rounds' }).closest('button') || screen.getByText('Rounds'));
    const table = await screen.findByTestId('rounds-table');
    expect(table).toHaveTextContent('Made');
    expect(table).toHaveTextContent('-2');
    await userEvent.click(screen.getByText('Double history'));
    expect(await screen.findByTestId('double-history')).toHaveTextContent('DOUBLED');
  });
});

describe('admin settings: rule profile', () => {
  const profile = {
    id: 'profile-0001', name: 'Standard 29', isDefault: true,
    config: { minBid: 16, maxBid: 28, matchRounds: 6, tieBreak: 'EXTRA_ROUND', maxExtraRounds: 1, enableDouble: true, doubleTimeoutSeconds: 10, roundDelayMs: 3000, firstDealerSeat: 0 },
  };
  it('exposes the 6-round fields and saves the merged config', async () => {
    settingsApi.get.mockResolvedValue({ data: {} });
    settingsApi.ruleProfiles.mockResolvedValue({ data: [profile] });
    settingsApi.updateRuleProfiles.mockResolvedValue({ data: { ...profile, config: { ...profile.config, matchRounds: 8 } } });
    renderWithProviders(<Settings />, { auth });
    const rounds = await screen.findByLabelText('matchRounds');
    expect(rounds).toHaveValue(6);
    expect(screen.getByLabelText('tieBreak')).toHaveValue('EXTRA_ROUND');
    expect(screen.getByLabelText('maxExtraRounds')).toHaveValue(1);
    expect(screen.getByLabelText('enableDouble')).toBeChecked();
    expect(screen.getByLabelText('doubleTimeoutSeconds')).toHaveValue(10);
    expect(screen.getByLabelText('roundDelayMs')).toHaveValue(3000);
    expect(screen.getByLabelText('firstDealerSeat')).toHaveValue('0');
    await userEvent.clear(rounds);
    await userEvent.type(rounds, '8');
    await userEvent.click(screen.getByText('Save match rules'));
    await waitFor(() => expect(settingsApi.updateRuleProfiles).toHaveBeenCalled());
    const sent = settingsApi.updateRuleProfiles.mock.calls[0][0];
    expect(sent).toMatchObject({ id: 'profile-0001', isDefault: true });
    expect(sent.config).toMatchObject({ matchRounds: 8, minBid: 16, tieBreak: 'EXTRA_ROUND' });
  });
});
