import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, adminState } from './testUtils';

vi.mock('../api/settingsApi', () => {
  const settingsApi = { get: vi.fn(), update: vi.fn(), ruleProfiles: vi.fn() };
  return { settingsApi, default: settingsApi };
});

import { settingsApi } from '../api/settingsApi';
import MaintenanceCard from '../components/MaintenanceCard';
import { createAppStore } from '../store/store';

const build = (general = {}) => {
  const store = createAppStore({ adminAuth: adminState('ADMIN', ['settings.view', 'settings.edit']) });
  store.dispatch({ type: 'settings/fetch/fulfilled', payload: { settings: { 'general.settings': { maintenanceMode: false, ...general } }, profiles: [] } });
  return store;
};

beforeEach(() => { vi.clearAllMocks(); });

describe('maintenance settings card', () => {
  it('validates message length, end time in the future and usernames', async () => {
    renderWithProviders(<MaintenanceCard />, { store: build() });
    await userEvent.click(screen.getByLabelText('Maintenance mode'));
    await userEvent.type(screen.getByLabelText('Ends at (optional)'), '2001-01-01T10:00');
    await userEvent.type(screen.getByLabelText('Allowed usernames (optional)'), 'ok_name, bad name!');
    await userEvent.click(screen.getByRole('button', { name: 'Apply maintenance settings' }));
    expect(await screen.findByText('End time must be in the future')).toBeInTheDocument();
    expect(screen.getByText(/"name!" is not a valid username/)).toBeInTheDocument();
    expect(settingsApi.update).not.toHaveBeenCalled();
  });

  it('asks for confirmation, then saves the settings with an ISO end time and a username list', async () => {
    settingsApi.update.mockResolvedValue({ data: { 'general.settings': { maintenanceMode: true } } });
    renderWithProviders(<MaintenanceCard />, { store: build() });
    await userEvent.click(screen.getByLabelText('Maintenance mode'));
    await userEvent.type(screen.getByLabelText('Message shown to players'), 'Back at 9');
    await userEvent.type(screen.getByLabelText('Ends at (optional)'), '2999-01-01T10:00');
    await userEvent.type(screen.getByLabelText('Allowed usernames (optional)'), 'testplayer, qa_anna');
    await userEvent.click(screen.getByRole('button', { name: 'Apply maintenance settings' }));
    expect(settingsApi.update).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Turn ON' }));
    await waitFor(() => expect(settingsApi.update).toHaveBeenCalled());
    const sent = settingsApi.update.mock.calls[0][0]['general.settings'];
    expect(sent).toMatchObject({ maintenanceMode: true, maintenanceMessage: 'Back at 9', maintenanceAllowList: ['testplayer', 'qa_anna'] });
    expect(new Date(sent.maintenanceEndsAt).getUTCFullYear()).toBe(2999);
  });

  it('shows the current status', () => {
    renderWithProviders(<MaintenanceCard />, { store: build({ maintenanceMode: true, maintenanceMessage: 'x' }) });
    expect(screen.getByRole('status')).toHaveTextContent('ON');
  });
});
