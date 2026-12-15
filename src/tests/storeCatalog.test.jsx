import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/rewardsAdminApi', () => {
  const api = { wallet: vi.fn(), adjust: vi.fn(), achievements: vi.fn(), updateAchievement: vi.fn(), themes: vi.fn(), storeItems: vi.fn(), updateStoreItem: vi.fn() };
  return { rewardsAdminApi: api, default: api };
});

import { rewardsAdminApi } from '../api/rewardsAdminApi';
import StoreCatalog from '../pages/StoreCatalog';

const items = [
  { key: 'ocean-blue', type: 'CARD_BACK', name: 'Ocean Blue', price: 150, minLevel: 1, rarity: 'COMMON', active: true },
  { key: 'dragon', type: 'CARD_BACK', name: 'Dragon', price: 1500, minLevel: 8, rarity: 'LEGENDARY', active: true },
];

beforeEach(() => {
  vi.clearAllMocks();
  rewardsAdminApi.storeItems.mockResolvedValue({ data: items });
});

describe('store catalog admin page', () => {
  it('lists items and saves a price / rarity / active change', async () => {
    rewardsAdminApi.updateStoreItem.mockResolvedValue({ data: { ...items[0], price: 99, rarity: 'RARE', active: false } });
    renderWithProviders(<StoreCatalog />, { auth: adminState('ADMIN', ['settings.view', 'settings.edit']) });
    const price = await screen.findByLabelText('ocean-blue price');
    expect(screen.getByLabelText('dragon rarity')).toHaveValue('LEGENDARY');
    const row = screen.getByTestId('store-row-ocean-blue');
    const save = row.querySelector('button');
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
    expect(await screen.findByTestId('store-row-golden-sultan')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Rarity filter'), 'EPIC');
    expect(screen.queryByTestId('store-row-golden-sultan')).toBeNull();
    expect(screen.getByTestId('store-row-royal-velvet')).toBeInTheDocument();
  });
});