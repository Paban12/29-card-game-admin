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

describe('admin live games (first to +6)', () => {
  it('list shows round, multiplier and cumulative match score', async () => {
    gamesApi.active.mockResolvedValue({ data: [{ id: 'g1abcdefgh', phase: 'BIDDING', round: 4, totalRounds: null, multiplier: 4, matchScore: { A: 3, B: -3 }, redBlack: { A: { red: 3, black: 0 }, B: { red: 0, black: 3 } }, winTarget: 6, matchStatus: 'IN_PROGRESS', players: [] }] });
    renderWithProviders(<Games />, { auth });
    expect(await screen.findByText('Round 4')).toBeInTheDocument();
    expect(screen.getByText('x4')).toBeInTheDocument();
    expect(screen.getByText('A 3 - B -3')).toBeInTheDocument();
    expect(screen.getAllByTestId('live-on-red')).toHaveLength(3);
    expect(screen.getAllByTestId('live-on-black')).toHaveLength(3);
    expect(screen.getAllByText('A 3R/0B - B 0R/3B').length).toBeGreaterThan(0);
  });

  it('detail shows round, multiplier, match score, round table and double history', async () => {
    gamesApi.get.mockResolvedValue({ data: detail });
    renderWithProviders(
      <Routes><Route path="/games/:id" element={<GameDetail />} /></Routes>,
      { auth, route: '/games/game-1234567890' },
    );
    expect(await screen.findByTestId('detail-round')).toHaveTextContent('Round 3');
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

describe('admin settings: match rules', () => {
  const profile = {
    id: 'profile-0001', name: 'Standard 29', isDefault: true,
    config: { minBid: 16, maxBid: 28, matchRounds: 6, tieBreak: 'EXTRA_ROUND', maxExtraRounds: 1, enableDouble: true, doubleTimeoutSeconds: 10, roundDelayMs: 3000, firstDealerSeat: 0 },
  };
  it('exposes the match fields (no fixed round count) and saves the merged config', async () => {
    settingsApi.get.mockResolvedValue({ data: {} });
    settingsApi.ruleProfiles.mockResolvedValue({ data: [profile] });
    settingsApi.updateRuleProfiles.mockResolvedValue({ data: { ...profile, config: { ...profile.config, doubleTimeoutSeconds: 12 } } });
    renderWithProviders(<Settings />, { auth });
    const dbl = await screen.findByLabelText('doubleTimeoutSeconds');
    expect(screen.queryByLabelText('matchRounds')).toBeNull();
    expect(screen.getByTestId('match-ending-note')).toHaveTextContent('no fixed number of rounds');
    expect(screen.getByLabelText('enableDouble')).toBeChecked();
    expect(screen.getByLabelText('doubleTimeoutSeconds')).toHaveValue(10);
    expect(screen.getByLabelText('roundDelayMs')).toHaveValue(3000);
    expect(screen.getByLabelText('firstDealerSeat')).toHaveValue('0');
    await userEvent.clear(dbl);
    await userEvent.type(dbl, '12');
    await userEvent.click(screen.getByText('Save match rules'));
    await waitFor(() => expect(settingsApi.updateRuleProfiles).toHaveBeenCalled());
    const sent = settingsApi.updateRuleProfiles.mock.calls[0][0];
    expect(sent).toMatchObject({ id: 'profile-0001', isDefault: true });
    expect(sent.config).toMatchObject({ doubleTimeoutSeconds: 12, minBid: 16 });
  });
});

describe('admin match ending', () => {
  const done = {
    ...detail, phase: 'GAME_COMPLETED', status: 'COMPLETED', matchStatus: 'COMPLETED', winnerTeam: 'A', winTarget: 6, maxRounds: 50, roundsPlayed: 9,
    redBlack: { A: { red: 6, black: 1 }, B: { red: 0, black: 2 } }, matchScore: { A: 6, B: -2 },
    roundResults: [{ round: 1, declarerTeam: 'A', bid: 17, success: true, multiplier: 1, gamePointsDelta: { A: 1, B: 0 }, matchScore: { A: 1, B: 0 }, redBlack: { A: { red: 1, black: 0 }, B: { red: 0, black: 0 } } }],
  };

  it('detail shows matchStatus, winner, dynamic rounds played, red/black and the running totals per round', async () => {
    gamesApi.get.mockResolvedValue({ data: done });
    renderWithProviders(<Routes><Route path="/games/:id" element={<GameDetail />} /></Routes>, { auth, route: '/games/game-1234567890' });
    expect(await screen.findByTestId('detail-end')).toHaveTextContent('Completed - Team A won - 9 rounds played - first to +6');
    expect(screen.getByTestId('detail-redblack')).toHaveTextContent('A 6R/1B - B 0R/2B');
    await userEvent.click(screen.getByText('Rounds'));
    expect(await screen.findByTestId('rounds-table')).toHaveTextContent('A 1R/0B - B 0R/0B');
  });

  it('settings show winTarget, maxRounds and the event pause and reject out-of-range values', async () => {
    settingsApi.get.mockResolvedValue({ data: { 'game.settings': { turnTimeoutSeconds: 30, reconnectWindowSeconds: 60, trickPauseMs: 2000, winTarget: 6, maxRounds: 50, eventDelayMs: 5000, chatEnabled: true } } });
    settingsApi.ruleProfiles.mockResolvedValue({ data: [] });
    renderWithProviders(<Settings />, { auth });
    const target = await screen.findByLabelText('winTarget');
    expect(target).toHaveValue(6);
    expect(screen.getByLabelText('maxRounds')).toHaveValue(50);
    expect(screen.getByLabelText('eventDelayMs')).toHaveValue(5000);
    await userEvent.clear(target);
    await userEvent.type(target, '2');
    expect(await screen.findByText('Must be at least 3')).toBeInTheDocument();
    await userEvent.clear(target);
    await userEvent.type(target, '13');
    expect(await screen.findByText('Must be at most 12')).toBeInTheDocument();
    const delay = screen.getByLabelText('eventDelayMs');
    await userEvent.clear(delay);
    await userEvent.type(delay, '15001');
    expect(await screen.findByText('Must be at most 15000')).toBeInTheDocument();
  });
});
