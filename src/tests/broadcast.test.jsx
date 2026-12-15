import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/broadcastApi', () => {
  const api = { list: vi.fn(), users: vi.fn(), preview: vi.fn(), send: vi.fn(), resend: vi.fn(), remove: vi.fn() };
  return { broadcastApi: api, default: api };
});

import broadcastApi from '../api/broadcastApi';
import Broadcast, { buildAudience } from '../pages/Broadcast';

const admin = adminState('ADMIN', ['broadcast.view', 'broadcast.send', 'wallet.adjust']);
const hist = { id: 'b1', title: 'Weekend promo', body: 'Double XP', kind: 'PROMO', recipients: 12, coinReward: 0, claimed: 0, createdAt: '2026-12-14T10:00:00Z', audience: { mode: 'ALL', levelMin: 5 } };

beforeEach(() => {
  vi.clearAllMocks();
  broadcastApi.list.mockResolvedValue({ data: [hist], meta: { page: 1, limit: 8, total: 1 } });
  broadcastApi.preview.mockResolvedValue({ data: { count: 12, total: 12, capped: false, cap: 5000, sample: [{ id: 'u1', username: 'alice' }] } });
});

describe('broadcast page', () => {
  it('validates title, counters and shows a live phone preview', async () => {
    renderWithProviders(<Broadcast />, { auth: admin });
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    expect(await screen.findByText('Give the announcement a title')).toBeInTheDocument();
    expect(broadcastApi.send).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Title'), 'Hello players');
    await userEvent.type(screen.getByLabelText('Message (optional)'), 'Big news');
    expect(screen.getByText('13/120')).toBeInTheDocument();
    expect(screen.getByText('8/500')).toBeInTheDocument();
    expect(screen.getByTestId('preview-title')).toHaveTextContent('Hello players');
    expect(screen.getByTestId('preview-body')).toHaveTextContent('Big news');
  });

  it('shows the recipient count before sending, asks to confirm, then sends the audience once', async () => {
    broadcastApi.send.mockResolvedValue({ data: { recipients: 12 } });
    renderWithProviders(<Broadcast />, { auth: admin });
    await userEvent.type(screen.getByLabelText('Title'), 'Hello players');
    await userEvent.type(screen.getByLabelText('Level from'), '5');
    expect(await screen.findByText(/will receive this/)).toBeInTheDocument();
    await waitFor(() => expect(broadcastApi.preview).toHaveBeenLastCalledWith({ mode: 'ALL', levelMin: 5 }));
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    expect(broadcastApi.send).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Send to 12 players' }));
    await waitFor(() => expect(broadcastApi.send).toHaveBeenCalledWith({ title: 'Hello players', body: '', kind: 'INFO', audience: { mode: 'ALL', levelMin: 5 } }));
  });

  it('rejects a level range that is back to front', async () => {
    renderWithProviders(<Broadcast />, { auth: admin });
    await userEvent.type(screen.getByLabelText('Level from'), '9');
    await userEvent.type(screen.getByLabelText('Level to'), '2');
    await userEvent.tab();
    expect(await screen.findByText('Maximum level must not be below the minimum')).toBeInTheDocument();
  });

  it('reward type needs a coin amount and sends it with the broadcast', async () => {
    broadcastApi.send.mockResolvedValue({ data: { recipients: 12 } });
    renderWithProviders(<Broadcast />, { auth: admin });
    await userEvent.selectOptions(screen.getByLabelText('Message type'), 'REWARD');
    await userEvent.type(screen.getByLabelText('Title'), 'Gift');
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    expect(await screen.findByText('Enter how many coins to give')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Coins each player can claim/), '100');
    expect(screen.getByText('Claim 100 coins')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /review and send/i }));
    await userEvent.click(await screen.findByRole('button', { name: /Send to 12 players/ }));
    await waitFor(() => expect(broadcastApi.send).toHaveBeenCalledWith(expect.objectContaining({ kind: 'REWARD', coinReward: 100 })));
  });

  it('selected players use a searchable multi-select', async () => {
    broadcastApi.users.mockResolvedValue({ data: [{ id: 'u1', username: 'alice', email: 'a@x.com' }, { id: 'u2', username: 'alina', email: 'b@x.com' }] });
    renderWithProviders(<Broadcast />, { auth: admin });
    await userEvent.selectOptions(screen.getByLabelText('Audience'), 'SELECTED');
    expect(await screen.findByText('0')).toBeInTheDocument(); // zero recipients until someone is picked
    await userEvent.type(screen.getByLabelText('Find players'), 'ali');
    await userEvent.click(await screen.findByRole('option', { name: /alice/ }));
    await userEvent.click(screen.getByRole('option', { name: /alina/ }));
    const chips = screen.getByLabelText('Selected players');
    expect(within(chips).getByText('alice')).toBeInTheDocument();
    await waitFor(() => expect(broadcastApi.preview).toHaveBeenLastCalledWith({ mode: 'SELECTED', userIds: ['u1', 'u2'] }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove alice' }));
    expect(within(screen.getByLabelText('Selected players')).queryByText('alice')).toBeNull();
  });

  it('history: duplicate copies into the form; resend and delete ask first', async () => {
    broadcastApi.resend.mockResolvedValue({ data: { recipients: 12 } });
    broadcastApi.remove.mockResolvedValue({ data: { deleted: true, recalledUnread: 3 } });
    renderWithProviders(<Broadcast />, { auth: admin });
    await screen.findByText('Weekend promo');
    await userEvent.click(screen.getByRole('button', { name: 'Row actions' }));
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Duplicate as template' }));
    expect(screen.getByLabelText('Title')).toHaveValue('Weekend promo');
    expect(screen.getByLabelText('Level from')).toHaveValue(5);
    await userEvent.click(screen.getByRole('button', { name: 'Row actions' }));
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Resend' }));
    await userEvent.click(screen.getByRole('button', { name: 'Resend' }));
    await waitFor(() => expect(broadcastApi.resend).toHaveBeenCalledWith('b1'));
    await userEvent.click(screen.getByRole('button', { name: 'Row actions' }));
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(broadcastApi.remove).toHaveBeenCalledWith('b1'));
  });

  it('view-only staff see the history but no composer or row actions', async () => {
    renderWithProviders(<Broadcast />, { auth: adminState('MODERATOR', ['broadcast.view']) });
    await screen.findByText('Weekend promo');
    expect(screen.queryByLabelText('Title')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Row actions' })).toBeNull();
    expect(broadcastApi.preview).not.toHaveBeenCalled();
  });

  it('builds the audience object', () => {
    expect(buildAudience({ mode: 'TEST' }, [])).toEqual({ mode: 'TEST' });
    expect(buildAudience({ mode: 'SELECTED' }, [{ id: 'x' }])).toEqual({ mode: 'SELECTED', userIds: ['x'] });
    expect(buildAudience({ mode: 'ALL', levelMin: '', levelMax: '10', topRank: '', lastLoginFrom: '', lastLoginTo: '', onlyOnline: true }, [])).toEqual({ mode: 'ALL', levelMax: 10, onlyOnline: true });
  });
});
