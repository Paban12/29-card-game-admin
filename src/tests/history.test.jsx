import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/historyApi', async () => {
  const actual = await vi.importActual('../api/historyApi');
  return {
    ...actual,
    historyApi: {
      games: vi.fn(), game: vi.fn(), coins: vi.fn(), purchases: vi.fn(), robots: vi.fn(), audit: vi.fn(), timeline: vi.fn(), insights: vi.fn(), health: vi.fn(), broadcast: vi.fn(),
    },
  };
});
vi.mock('../utils/csv', async () => {
  const actual = await vi.importActual('../utils/csv');
  return { ...actual, downloadCsv: vi.fn() };
});

import { toast } from 'react-toastify';
import { historyApi } from '../api/historyApi';
import { downloadCsv } from '../utils/csv';
import { CoinHistory, GameHistory, PurchaseHistory, RobotHistory } from '../pages/History';
import PlayerTimeline from '../components/history/PlayerTimeline';
import PlayingCard, { parseCard } from '../components/cards/PlayingCard';
import LiveTable from '../components/cards/LiveTable';
import Broadcast from '../pages/Broadcast';
import { InsightsWidgets, SystemHealth } from '../components/DashboardWidgets';

const auth = adminState('SUPER_ADMIN');
const players = [
  { seat: 0, team: 'A', username: 'ann', isRobot: false }, { seat: 1, team: 'B', username: 'Rusty', isRobot: true },
  { seat: 2, team: 'A', username: 'bob', isRobot: false }, { seat: 3, team: 'B', username: 'Bolt', isRobot: true },
];
const game = {
  id: 'g1234567-aaaa', roomId: 'r1234567-bbbb', variant: 'STANDARD', status: 'COMPLETED', startedAt: '2026-01-10T10:00:00Z', endedAt: '2026-01-10T10:20:00Z', durationSec: 1200,
  players, winnerTeam: 'A', scoreA: 6, scoreB: -2, roundsPlayed: 1,
  rounds: [{ round: 1, contractAmount: 17, contractTeam: 'A', trumpSuit: 'H', multiplier: 2, success: true, gamePointsDelta: { A: 2, B: -2 }, pairInfo: { hasTrumpPair: true, originalBid: 17, adjustedBid: 15, pairAdjustment: -2, pairOwnerTeam: 'A' } }],
};
const page = (data, total = data.length) => ({ data, meta: { page: 1, limit: 10, total } });

beforeEach(() => { vi.clearAllMocks(); });

describe('game history page', () => {
  it('lists finished games with teams, bids, winner and duration', async () => {
    historyApi.games.mockResolvedValue(page([game]));
    renderWithProviders(<GameHistory />, { auth });
    expect(await screen.findByText('g1234567')).toBeInTheDocument();
    expect(screen.getByText('A: ann + bob')).toBeInTheDocument();
    expect(screen.getByText('Team A')).toBeInTheDocument();
    expect(screen.getByText('20m 0s')).toBeInTheDocument();
    expect(screen.getByText('6 : -2')).toBeInTheDocument();
  });

  it('passes search, filters and sort to the server and resets to page 1', async () => {
    historyApi.games.mockResolvedValue(page([game], 30));
    renderWithProviders(<GameHistory />, { auth });
    await screen.findByText('g1234567');
    await userEvent.selectOptions(screen.getByLabelText('Variant'), 'JOKER');
    await waitFor(() => expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ variant: 'JOKER', page: 1 })));
    await userEvent.type(screen.getByLabelText('Player name, game id or room id'), 'ann');
    await waitFor(() => expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'ann' })));
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })));
    await userEvent.click(screen.getByText('Date'));
    await waitFor(() => expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'startedAt' })));
  });

  it('applies a valid date range and blocks an end date before the start date', async () => {
    historyApi.games.mockResolvedValue(page([game]));
    renderWithProviders(<GameHistory />, { auth });
    await screen.findByText('g1234567');
    const from = screen.getByLabelText('From');
    const to = screen.getByLabelText('To');
    fireEvent.change(from, { target: { value: '2026-01-10' } });
    await waitFor(() => expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ from: '2026-01-10' })));
    historyApi.games.mockClear();
    fireEvent.change(to, { target: { value: '2026-01-01' } });
    fireEvent.blur(to);
    expect(await screen.findByRole('alert')).toHaveTextContent(/on or after/i);
    expect(historyApi.games).not.toHaveBeenCalled();
  });

  it('exports the current filtered view as CSV', async () => {
    historyApi.games.mockResolvedValue(page([game]));
    renderWithProviders(<GameHistory />, { auth });
    await screen.findByText('g1234567');
    await userEvent.click(screen.getByRole('button', { name: /export csv/i }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled());
    const [name, text] = downloadCsv.mock.calls[0];
    expect(name).toMatch(/^game-history-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(text.split('\r\n')[0]).toContain('Game ID');
    expect(text).toContain('R1: 17 by A x2');
    expect(historyApi.games).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 100 }));
  });

  it('shows an error with retry and an empty state', async () => {
    historyApi.games.mockRejectedValueOnce(new Error('Boom'));
    renderWithProviders(<GameHistory />, { auth });
    expect(await screen.findByText('Boom')).toBeInTheDocument();
    historyApi.games.mockResolvedValue(page([]));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No finished games match these filters')).toBeInTheDocument();
  });

  it('opens a detail drawer: round summary, and says so when trick cards were not stored', async () => {
    historyApi.games.mockResolvedValue(page([game]));
    historyApi.game.mockResolvedValue({ data: { ...game, bids: [{ round: 1, seat: 0, action: 'bid', amount: 17, isRobot: false }], tricks: [], tricksStored: false, doubleHistory: [{ round: 1, state: 'DOUBLED', multiplier: 2, by: 'A' }] } });
    renderWithProviders(<GameHistory />, { auth });
    await userEvent.click(await screen.findByText('g1234567'));
    const detail = await screen.findByTestId('game-history-detail');
    expect(within(detail).getByText('17 by A x2')).toBeInTheDocument();
    expect(within(detail).getByText(/Pair K\+Q: bid 17 to 15/)).toBeInTheDocument();
    expect(within(detail).getByText('DOUBLED')).toBeInTheDocument();
    expect(within(detail).getByTestId('tricks-not-stored')).toHaveTextContent(/not stored/i);
    expect(within(detail).queryByRole('img', { name: /of Hearts/ })).not.toBeInTheDocument();
  });

  it('draws the 4 cards of each trick as SVG when they are stored', async () => {
    historyApi.games.mockResolvedValue(page([game]));
    historyApi.game.mockResolvedValue({ data: { ...game, bids: [], doubleHistory: [], tricksStored: true, tricks: [{ round: 1, trickNumber: 1, leadSeat: 0, winnerSeat: 2, points: 3, plays: [{ seat: 0, card: 'JH' }, { seat: 1, card: '9S' }, { seat: 2, card: 'AH' }, { seat: 3, card: 'KD' }] }] } });
    renderWithProviders(<GameHistory />, { auth });
    await userEvent.click(await screen.findByText('g1234567'));
    const detail = await screen.findByTestId('game-history-detail');
    expect(within(detail).getAllByRole('img', { name: /of (Hearts|Spades|Diamonds)/ })).toHaveLength(4);
    expect(within(detail).getByText(/won by bob \(3 pts\)/)).toBeInTheDocument();
  });
});

describe('coin, purchase and robot history', () => {
  it('shows coin credits and debits', async () => {
    historyApi.coins.mockResolvedValue(page([
      { id: 't1', userId: 'u1', username: 'ann', amount: 500, type: 'ADMIN_ADJUST', balanceAfter: 500, note: 'bonus', createdAt: '2026-01-01T00:00:00Z' },
      { id: 't2', userId: 'u1', username: 'ann', amount: -200, type: 'STORE_PURCHASE', refId: 'gold-back', balanceAfter: 300, createdAt: '2026-01-02T00:00:00Z' },
    ]));
    renderWithProviders(<CoinHistory />, { auth });
    expect(await screen.findByText('+500')).toHaveClass('pos');
    expect(screen.getByText('-200')).toHaveClass('neg');
    await userEvent.selectOptions(screen.getByLabelText('Direction'), 'debit');
    await waitFor(() => expect(historyApi.coins).toHaveBeenLastCalledWith(expect.objectContaining({ direction: 'debit' })));
  });

  it('filters purchases by kind', async () => {
    historyApi.purchases.mockResolvedValue(page([{ id: 't3', userId: 'u1', username: 'ann', amount: -300, type: 'THEME_PURCHASE', refId: 'ocean', balanceAfter: 10, createdAt: '2026-01-02T00:00:00Z' }]));
    renderWithProviders(<PurchaseHistory />, { auth });
    expect(await screen.findByText('ocean')).toBeInTheDocument();
    expect(screen.getByText('300 coins')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'STORE_PURCHASE');
    await waitFor(() => expect(historyApi.purchases).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'STORE_PURCHASE' })));
  });

  it('lists robot actions and filters by result', async () => {
    historyApi.robots.mockResolvedValue(page([{ id: 'r1', robotName: 'Rusty', difficulty: 'HARD', actionType: 'bid', gameId: 'g1234567', delayMs: 300, success: true, createdAt: '2026-01-02T00:00:00Z' }]));
    renderWithProviders(<RobotHistory />, { auth });
    expect(await screen.findByText('Rusty')).toBeInTheDocument();
    expect(screen.getByText('300 ms')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Result'), 'false');
    await waitFor(() => expect(historyApi.robots).toHaveBeenLastCalledWith(expect.objectContaining({ success: 'false' })));
  });
});

describe('player timeline', () => {
  it('renders merged activity and filters by type', async () => {
    historyApi.timeline.mockResolvedValue(page([
      { id: 'login:1', type: 'login', at: '2026-01-03T00:00:00Z', title: 'Logged in', detail: '1.2.3.4' },
      { id: 'coin:1', type: 'purchase', at: '2026-01-02T00:00:00Z', title: 'STORE_PURCHASE -200 coins', balanceAfter: 300 },
    ]));
    renderWithProviders(<PlayerTimeline userId="u1" />, { auth });
    expect(await screen.findByText('Logged in')).toBeInTheDocument();
    expect(screen.getByText('STORE_PURCHASE -200 coins')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Activity type'), 'purchase');
    await waitFor(() => expect(historyApi.timeline).toHaveBeenLastCalledWith('u1', expect.objectContaining({ type: 'purchase' })));
  });

  it('shows an empty state', async () => {
    historyApi.timeline.mockResolvedValue(page([]));
    renderWithProviders(<PlayerTimeline userId="u1" />, { auth });
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
  });
});

describe('SVG cards', () => {
  it('parses engine codes and draws suits, ranks, joker and back', () => {
    expect(parseCard('10S')).toEqual({ rank: '10', suit: 'S', joker: false });
    expect(parseCard('JK1').joker).toBe(true);
    expect(parseCard('zz')).toBeNull();
    const { container } = render(<><PlayingCard code="QD" /><PlayingCard code="JK2" /><PlayingCard back /></>);
    expect(screen.getByRole('img', { name: 'Q of Diamonds' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Joker' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Face-down card' })).toBeInTheDocument();
    expect(container.querySelectorAll('img')).toHaveLength(0); // never PNG images
  });

  it('shows the cards currently on a live table without any hand', () => {
    render(<LiveTable game={{ id: 'g9999999', players, state: { phase: 'PLAYING', trickNumber: 2, currentTurnSeat: 2, currentTrick: { plays: [{ seat: 0, card: 'JH' }, { seat: 1, card: '9H' }] } } }} />);
    expect(screen.getAllByRole('img', { name: /of Hearts/ })).toHaveLength(2);
    expect(screen.getByText('ann')).toBeInTheDocument();
  });
});

describe('dashboard widgets and broadcast', () => {
  it('shows top players, coins in circulation and server health from real endpoints', async () => {
    historyApi.insights.mockResolvedValue({ data: { topPlayers: [{ userId: 'u1', username: 'ann', displayName: 'Ann', level: 4, gamesPlayed: 8, gamesWon: 6, winRate: 75 }], coins: { inCirculation: 1500, totalEarned: 2500, totalSpent: 1000, wallets: 3 } } });
    historyApi.health.mockResolvedValue({ data: { status: 'ok', db: 'up', uptime: 3700 } });
    renderWithProviders(<><InsightsWidgets /><SystemHealth /></>, { auth });
    expect(await screen.findByText('Ann')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByTestId('stat-Coins in circulation')).toHaveTextContent('1,500');
    expect(await screen.findByText('All systems normal')).toBeInTheDocument();
  });

  it('shows an error state when insights fail', async () => {
    historyApi.insights.mockRejectedValue(new Error('nope'));
    renderWithProviders(<InsightsWidgets />, { auth });
    expect(await screen.findByText('Could not load top players')).toBeInTheDocument();
  });

  it('validates the broadcast, asks to confirm, then sends once', async () => {
    historyApi.broadcast.mockResolvedValue({ data: { recipients: 3, capped: false } });
    renderWithProviders(<Broadcast />, { auth });
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    expect(await screen.findByText('Give the announcement a title')).toBeInTheDocument();
    expect(historyApi.broadcast).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Title'), 'Maintenance tonight');
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    await userEvent.click(await screen.findByRole('button', { name: /send to all players/i }));
    await waitFor(() => expect(historyApi.broadcast).toHaveBeenCalledWith({ title: 'Maintenance tonight', body: '' }));
    expect(toast.success).toHaveBeenCalledWith('Announcement sent to 3 players');
  });
});
