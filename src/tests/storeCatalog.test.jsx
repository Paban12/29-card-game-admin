import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = { wallet: vi.fn(), adjust: vi.fn(), achievements: vi.fn(), updateAchievement: vi.fn(), themes: vi.fn(), storeItems: vi.fn(), storeStats: vi.fn(), updateStoreItem: vi.fn() };
  return { rewardsAdminApi: api, default: api };
});

import { rewardsAdminApi } from '../api/rewardsAdminApi';
import StoreCatalog from '../pages/StoreCatalog';

const openAll = async () => userEvent.click(await screen.findByRole('button', { name: /All items/ }));

const items = [
  { key: 'ocean-blue', type: 'CARD_BACK', name: 'Ocean Blue', price: 150, minLevel: 1, rarity: 'COMMON', active: true },
  { key: 'dragon', type: 'CARD_BACK', name: 'Dragon', price: 1500, minLevel: 8, rarity: 'LEGENDARY', active: true },
];

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.storeItems.mockResolvedValue({ data: items });
  rewardsAdminApi.storeStats.mockResolvedValue({ data: { purchases: 7, coins: 2100, items: { 'ocean-blue': { purchases: 5, coins: 750 } } } });
});

describe('store catalog admin page', () => {
  it('lists items and saves a price / rarity / active change', async () => {
    rewardsAdminApi.updateStoreItem.mockResolvedValue({ data: { ...items[0], price: 99, rarity: 'RARE', active: false } });
    renderWithProviders(<StoreCatalog />, { auth: adminState('ADMIN', ['settings.view', 'settings.edit']) });
    await openAll();
    await userEvent.click(await screen.findByRole('button', { name: /Table view/ }));
    const price = await screen.findByLabelText('ocean-blue price');
    expect(screen.getByLabelText('dragon rarity')).toHaveValue('LEGENDARY');
    const row = screen.getByTestId('store-row-ocean-blue');
    const save = within(row).getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await userEvent.clear(price);
    await userEvent.type(price, '99');
    await userEvent.selectOptions(screen.getByLabelText('ocean-blue rarity'), 'RARE');
    await userEvent.click(screen.getByLabelText('ocean-blue active'));
    await userEvent.click(save);
    await waitFor(() => expect(rewardsAdminApi.updateStoreItem).toHaveBeenCalledWith('ocean-blue', expect.objectContaining({ price: 99, rarity: 'RARE', active: false })));
  });

  it('shows the new premium table themes and filters by rarity', async () => {
    rewardsAdminApi.storeItems.mockResolvedValue({ data: [...items, { key: 'golden-sultan', type: 'TABLE_THEME', name: 'Golden Sultan', price: 5000, minLevel: 12, rarity: 'LEGENDARY', active: true }, { key: 'royal-velvet', type: 'TABLE_THEME', name: 'Royal Velvet', price: 2000, minLevel: 6, rarity: 'EPIC', active: true }] });
    renderWithProviders(<StoreCatalog />, { auth: adminState('ADMIN', ['settings.view', 'settings.edit']) });
    await openAll();
    await userEvent.click(await screen.findByRole('button', { name: /Table view/ }));
    expect(await screen.findByTestId('store-row-golden-sultan')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Rarity filter'), 'EPIC');
    expect(screen.queryByTestId('store-row-golden-sultan')).toBeNull();
    expect(screen.getByTestId('store-row-royal-velvet')).toBeInTheDocument();
  });
});

describe('store graphics', () => {
  const all = [
    ...items,
    { key: 'golden-crown', type: 'CARD_BACK', name: 'Golden Crown', price: 3000, minLevel: 10, rarity: 'LEGENDARY', active: true, config: { primary: '#2a1a02', secondary: '#f5c542', pattern: 'golden-crown' } },
    { key: 'royal-gold', type: 'CARD_FACE', name: 'Royal Gold', price: 900, minLevel: 5, rarity: 'EPIC', active: false, config: 'royal' },
    { key: 'royal-velvet', type: 'TABLE_THEME', name: 'Royal Velvet', price: 2000, minLevel: 6, rarity: 'EPIC', active: true, config: { felt: { base: '#6d28d9', mid: '#4c1d95', edge: '#1e0a47' }, rim: { color: '#2e1065', highlight: '#e9b949' }, cardBack: { primary: '#2e1065', secondary: '#f5c542' }, accent: '#c4b5fd' } },
    { key: 'four-colour', type: 'SUIT_COLORS', name: '4-Colour', price: 250, minLevel: 1, rarity: 'RARE', active: true, config: { hearts: '#dc2626', diamonds: '#2563eb', clubs: '#16a34a', spades: '#111827' } },
  ].map((i) => ({ config: { primary: '#0c4a6e', secondary: '#7dd3fc', pattern: 'waves' }, ...i }));
  const auth = adminState('ADMIN', ['settings.view', 'settings.edit']);
  beforeEach(() => { rewardsAdminApi.storeItems.mockResolvedValue({ data: all }); });

  it('draws every kind of item as inline SVG (no images) with a rarity glow', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    await openAll();
    expect(await screen.findByTestId('store-grid')).toBeInTheDocument();
    for (const key of ['ocean-blue', 'golden-crown', 'royal-gold', 'royal-velvet', 'four-colour']) {
      const art = screen.getByTestId(`art-${key}`);
      expect(art.querySelector('svg')).toBeTruthy();
      expect(art.querySelector('img')).toBeNull();
    }
    expect(screen.getByTestId('art-golden-crown')).toHaveClass('glow-legendary');
    expect(screen.getByTestId('art-royal-velvet')).toHaveClass('glow-epic');
  });

  it('shows stat cards from the items and the real purchase totals', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    const stats = await screen.findByTestId('store-stats');
    expect(stats).toHaveTextContent('Items');
    await waitFor(() => expect(stats).toHaveTextContent('2,100 coins spent'));
    expect(screen.getByTestId('stat-Purchases')).toBeInTheDocument();
    expect(screen.getByTestId('stat-Legendary')).toHaveTextContent('2');
  });

  it('filters by type, rarity and status in the grid', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    await openAll();
    await screen.findByTestId('store-grid');
    await userEvent.selectOptions(screen.getByLabelText('Status filter'), 'disabled');
    expect(screen.getByTestId('tile-royal-gold')).toBeInTheDocument();
    expect(screen.queryByTestId('tile-dragon')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Status filter'), '');
    await userEvent.selectOptions(screen.getByLabelText('Type filter'), 'TABLE_THEME');
    expect(screen.getByTestId('tile-royal-velvet')).toBeInTheDocument();
    expect(screen.queryByTestId('tile-ocean-blue')).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Type filter'), '');
    await userEvent.selectOptions(screen.getByLabelText('Rarity filter'), 'LEGENDARY');
    expect(screen.queryByTestId('tile-ocean-blue')).toBeNull();
    expect(screen.getByTestId('tile-golden-crown')).toBeInTheDocument();
  });

  it('opens a preview drawer with details and saves an edit from it', async () => {
    rewardsAdminApi.updateStoreItem.mockResolvedValue({ data: { ...all[0], price: 120 } });
    renderWithProviders(<StoreCatalog />, { auth });
    await openAll();
    await userEvent.click(await screen.findByTestId('tile-ocean-blue'));
    const drawer = await screen.findByTestId('store-drawer');
    expect(drawer).toHaveTextContent('Card back');
    expect(drawer).toHaveTextContent('5 (750 coins)');
    const price = screen.getByLabelText('Item price');
    await userEvent.clear(price); await userEvent.type(price, '99999999');
    expect(screen.getByText('Price: whole number, 0 to 10,000,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await userEvent.clear(price); await userEvent.type(price, '120');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(rewardsAdminApi.updateStoreItem).toHaveBeenCalledWith('ocean-blue', expect.objectContaining({ price: 120 })));
  });

  it('view-only admins cannot edit from the drawer', async () => {
    renderWithProviders(<StoreCatalog />, { auth: adminState('MODERATOR', ['settings.view']) });
    await openAll();
    await userEvent.click(await screen.findByTestId('tile-ocean-blue'));
    expect(await screen.findByText(/view this item but not change it/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Item price')).toBeNull();
  });
});