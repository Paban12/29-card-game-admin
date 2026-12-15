import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = { wallet: vi.fn(), adjust: vi.fn(), achievements: vi.fn(), updateAchievement: vi.fn(), themes: vi.fn(), storeItems: vi.fn(), storeStats: vi.fn(), updateStoreItem: vi.fn() };
  return { rewardsAdminApi: api, default: api };
});

import { rewardsAdminApi } from '../api/rewardsAdminApi';
import StoreCatalog from '../pages/StoreCatalog';
import { hasPreview } from '../components/store/cosmeticArt';

const req = createRequire(import.meta.url);
const catalog = req(path.resolve(process.cwd(), '../backend/src/modules/store/catalog.js'));
const all = catalog.STORE_ITEMS.map((i) => ({ ...i, config: typeof i.config === 'string' ? { style: i.config } : i.config }));
const auth = adminState('ADMIN', ['settings.view', 'settings.edit']);
const count = (t) => all.filter((i) => i.type === t).length;

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.storeItems.mockResolvedValue({ data: all });
  rewardsAdminApi.storeStats.mockResolvedValue({ data: { purchases: 0, coins: 0, items: {} } });
});

describe('admin Card Themes page', () => {
  it('shows three category rows with real counts and at most 8 tiles each', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    expect(await screen.findByRole('heading', { name: 'Card Themes' })).toBeInTheDocument();
    expect(screen.getByText('Browse and customize card back, card front and table themes')).toBeInTheDocument();
    for (const [type, title] of [['CARD_BACK', 'Card Back'], ['CARD_FACE', 'Card Front'], ['TABLE_THEME', 'Table Theme']]) {
      const row = await screen.findByTestId(`category-${type}`);
      expect(within(row).getByRole('heading', { name: title })).toBeInTheDocument();
      expect(row).toHaveTextContent(`(${count(type)} items)`);
      expect(within(screen.getByTestId(`strip-${type}`)).getAllByRole('button')).toHaveLength(8);
    }
    expect(screen.getByTestId('suit-bar')).toHaveTextContent('4 Suit Colors Available');
    ['Spade', 'Heart', 'Club', 'Diamond'].forEach((s) => expect(screen.getByTestId('suit-bar')).toHaveTextContent(s));
  });

  it('View All opens the full list of that category and Back returns to the rows', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    await userEvent.click(await screen.findByTestId('view-all-CARD_FACE'));
    const grid = await screen.findByTestId('store-grid');
    expect(within(grid).getAllByRole('button')).toHaveLength(count('CARD_FACE'));
    expect(screen.getByTestId('tile-royal-castle')).toBeInTheDocument();
    expect(screen.queryByTestId('tile-neon-wave')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Table view/ }));
    expect(screen.getByTestId('store-row-ocean-kingdom')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Back to Card Themes/ }));
    expect(await screen.findByTestId('category-rows')).toBeInTheDocument();
  });

  it('filters and search apply to the rows', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    await screen.findByTestId('category-rows');
    await userEvent.selectOptions(screen.getByLabelText('Rarity filter'), 'LEGENDARY');
    const strip = screen.getByTestId('strip-TABLE_THEME');
    expect(within(strip).queryByTestId('strip-wooden-classic')).toBeNull();
    expect(within(strip).getByTestId('strip-royal-purple')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Rarity filter'), '');
    await userEvent.type(screen.getByPlaceholderText('Search themes...'), 'neon wave');
    await waitFor(() => expect(within(screen.getByTestId('strip-CARD_BACK')).getAllByRole('button')).toHaveLength(1));
    expect(screen.getByTestId('category-CARD_FACE')).toHaveTextContent('No card fronts match');
  });

  it('draws the supplied artwork as images and shows the catalog badge', async () => {
    renderWithProviders(<StoreCatalog />, { auth });
    await userEvent.click(await screen.findByTestId('view-all-TABLE_THEME'));
    const art = await screen.findByTestId('art-galaxy-blue');
    expect(art.querySelector('img').getAttribute('src')).toBe('/store/themes/galaxy-blue.png');
    expect(screen.getByTestId('badge-galaxy-blue')).toHaveTextContent('HOT');
    await userEvent.click(screen.getByTestId('tile-galaxy-blue'));
    expect(await screen.findByTestId('store-drawer')).toHaveTextContent('galaxy-blue');
  });

  it('every new catalog item has a preview and its asset files exist', () => {
    const art = all.filter((i) => catalog.NEW_KEYS_IMAGES.includes(i.key));
    expect(art).toHaveLength(24);
    art.forEach((i) => {
      expect(hasPreview(i), i.key).toBe(true);
      [i.config.image, i.config.strip].filter(Boolean).forEach((f) => expect(fs.existsSync(path.join(process.cwd(), 'public', f)), f).toBe(true));
    });
  });
});
