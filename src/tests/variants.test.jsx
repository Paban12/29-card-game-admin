import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders, adminState } from './testUtils';
import { GameDetail } from '../pages/Games';
import Settings from '../pages/Settings';

vi.mock('../api/gamesApi', () => ({ gamesApi: { list: vi.fn(), active: vi.fn(), get: vi.fn() } }));
vi.mock('../api/settingsApi', () => ({ settingsApi: { get: vi.fn(), update: vi.fn(), ruleProfiles: vi.fn(), updateRuleProfiles: vi.fn() } }));

import { gamesApi } from '../api/gamesApi';
import { settingsApi } from '../api/settingsApi';

const auth = adminState('SUPER_ADMIN', ['games.view', 'settings.view', 'settings.edit']);
const profile = {
  id: 'profile-0001', name: 'Standard 29', isDefault: true,
  config: { minBid: 16, maxBid: 28, matchRounds: 6, enableDouble: true, enableRedouble: true, trumpMode: 'hidden', standardMode: true, seventhCardMode: false, jokerMode: false, jokerPick: false, jokerCount: 1, jokerPoints: 0, jokerHighest: true, jokerPriority: 'FIRST_PLAYED', jokerPlayRestriction: 'ANYTIME', lastTrickBonus: 1 },
};

beforeEach(() => {
  vi.clearAllMocks();
  settingsApi.get.mockResolvedValue({ data: { 'game.settings': { allowRoomVariants: false } } });
  settingsApi.ruleProfiles.mockResolvedValue({ data: [profile] });
  settingsApi.update.mockResolvedValue({ data: {} });
  settingsApi.updateRuleProfiles.mockResolvedValue({ data: profile });
});

describe('admin: Game Rules Configuration', () => {
  it('standard mode is on by default: variants are disabled, trump selection is locked on, notice is shown', async () => {
    renderWithProviders(<Settings />, { auth });
    expect(await screen.findByTestId('game-rules-config')).toBeInTheDocument();
    expect(screen.getByLabelText('Standard 29 Mode')).toBeChecked();
    expect(screen.getByLabelText('Trump Selection')).toBeChecked();
    expect(screen.getByLabelText('Trump Selection')).toBeDisabled();
    expect(screen.getByLabelText('7th Card Mode')).toBeDisabled();
    expect(screen.getByLabelText('Joker Mode')).toBeDisabled();
    expect(screen.getByLabelText('Joker Pick')).toBeDisabled();
    expect(screen.getByLabelText('Hidden Trump')).toBeChecked();
    expect(screen.getByLabelText('Redouble')).toBeChecked();
    expect(screen.getByLabelText('Match Rounds')).toHaveValue(6);
    expect(screen.getByTestId('rules-notice')).toHaveTextContent('new matches only');
  });

  it('turning standard off enables the variants; joker options follow joker mode; save sends the flags and room-variant switch', async () => {
    renderWithProviders(<Settings />, { auth });
    await screen.findByTestId('game-rules-config');
    await userEvent.click(screen.getByLabelText('Standard 29 Mode'));
    expect(screen.getByLabelText('Standard 29 Mode')).not.toBeChecked();
    expect(screen.getByLabelText('7th Card Mode')).toBeEnabled();
    expect(screen.getByLabelText('Number of Jokers')).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Joker Mode'));
    expect(screen.getByLabelText('Number of Jokers')).toBeEnabled();
    expect(screen.getByLabelText('Joker Pick')).toBeEnabled();
    expect(screen.getByLabelText('Joker priority')).toBeDisabled(); // needs 2 jokers
    await userEvent.selectOptions(screen.getByLabelText('Number of Jokers'), '2');
    expect(screen.getByLabelText('Joker priority')).toBeEnabled();
    await userEvent.selectOptions(screen.getByLabelText('Joker priority'), 'LAST_PLAYED');
    await userEvent.selectOptions(screen.getByLabelText('Joker play restriction'), 'ONLY_WHEN_CANNOT_FOLLOW');
    await userEvent.click(screen.getByLabelText('Joker Highest Priority'));
    await userEvent.clear(screen.getByLabelText('Joker Points'));
    await userEvent.type(screen.getByLabelText('Joker Points'), '2');
    await userEvent.click(screen.getByLabelText('Joker Pick'));
    await userEvent.click(screen.getByLabelText('Redouble'));
    await userEvent.click(screen.getByLabelText('Allow room variants'));
    expect(screen.getByTestId('rules-summary')).toHaveTextContent('joker point');
    await userEvent.click(screen.getByTestId('save-game-rules'));
    await waitFor(() => expect(settingsApi.updateRuleProfiles).toHaveBeenCalled());
    const cfg = settingsApi.updateRuleProfiles.mock.calls[0][0].config;
    expect(cfg).toMatchObject({
      standardMode: false, jokerMode: true, jokerPick: true, jokerCount: 2, jokerPriority: 'LAST_PLAYED', jokerPlayRestriction: 'ONLY_WHEN_CANNOT_FOLLOW',
      jokerHighest: false, jokerPoints: 2, enableRedouble: false, seventhCardMode: false,
    });
    await waitFor(() => expect(settingsApi.update).toHaveBeenCalledWith({ 'game.settings': { allowRoomVariants: true } }));
  });

  it('turning Standard 29 Mode back on switches every variant off', async () => {
    const jp = { ...profile, config: { ...profile.config, standardMode: false, jokerMode: true, jokerPick: true, seventhCardMode: true } };
    settingsApi.ruleProfiles.mockResolvedValue({ data: [jp] });
    renderWithProviders(<Settings />, { auth });
    await screen.findByTestId('game-rules-config');
    expect(screen.getByLabelText('Joker Mode')).toBeChecked();
    expect(screen.getByLabelText('7th Card Mode')).toBeChecked();
    await userEvent.click(screen.getByLabelText('Standard 29 Mode'));
    expect(screen.getByLabelText('Joker Mode')).not.toBeChecked();
    expect(screen.getByLabelText('7th Card Mode')).not.toBeChecked();
    expect(screen.getByLabelText('Joker Pick')).not.toBeChecked();
    await userEvent.click(screen.getByTestId('save-game-rules'));
    await waitFor(() => expect(settingsApi.updateRuleProfiles).toHaveBeenCalled());
    expect(settingsApi.updateRuleProfiles.mock.calls[0][0].config).toMatchObject({ standardMode: true, jokerMode: false, jokerPick: false, seventhCardMode: false });
  });

  it('is read-only without settings.edit', async () => {
    renderWithProviders(<Settings />, { auth: adminState('SUPPORT', ['settings.view']) });
    await screen.findByTestId('game-rules-config');
    expect(screen.getByLabelText('Match Rounds')).toBeDisabled();
    expect(screen.queryByTestId('save-game-rules')).toBeNull();
  });
});

describe('admin: game detail shows the variant', () => {
  it('variant tab: 7th card status, joker pick and joker plays (never the swapped card)', async () => {
    gamesApi.get.mockResolvedValue({
      data: {
        id: 'game-variant-0001', phase: 'GAME_PLAYING', status: 'PLAYING', variant: 'JOKER', matchScore: { A: 0, B: 0 }, players: [],
        rules: { variant: 'JOKER', jokerMode: true, jokerPick: true, jokerCount: 2, jokerPoints: 1 },
        rounds: [{ round: 1, dealerSeat: 0, status: 'PLAYING', trumpSelectionMode: 'SEVENTH_CARD', seventhCard: { status: 'HIDDEN' }, jokerPick: { slot: 2, hit: true } }],
        jokerPlays: [{ seat: 1, card: 'JK1' }],
      },
    });
    renderWithProviders(<Routes><Route path="/games/:id" element={<GameDetail />} /></Routes>, { auth, route: '/games/game-variant-0001' });
    await screen.findByTestId('detail-round');
    await userEvent.click(screen.getByText('Variant'));
    const tab = await screen.findByTestId('variant-tab');
    expect(tab).toHaveTextContent('JOKER');
    expect(tab).toHaveTextContent('SEVENTH_CARD');
    expect(tab).toHaveTextContent('HIDDEN');
    expect(tab).toHaveTextContent('slot 3: joker');
    expect(tab).toHaveTextContent('JK1');
    expect(tab).not.toHaveTextContent('swapped');
  });
});
