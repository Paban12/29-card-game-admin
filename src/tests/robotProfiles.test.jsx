import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'react-toastify';
import { renderWithProviders, adminState } from './testUtils';
import { robotApi } from '../api/robotApi';
import Robots from '../pages/Robots';
import RobotAvatar, { ROBOT_AVATAR_KEYS } from '../components/RobotAvatar';
import { validateRobotName } from '../features/robot/robotSlice';

vi.mock('../api/robotApi', () => ({
  robotApi: {
    getConfig: vi.fn().mockResolvedValue({ data: { config: { enabled: true, names: ['Bot A', 'Bot B'] }, profiles: [
      { id: 'p1', name: 'Bot A', avatar: 'robot-1', difficulty: 'EASY', enabled: true },
      { id: 'p2', name: 'Bot B', avatar: 'robot-2', difficulty: 'HARD', enabled: true },
    ] } }),
    avatars: vi.fn().mockResolvedValue({ data: { avatars: Array.from({ length: 12 }, (_, i) => `robot-${i + 1}`) } }),
    createProfile: vi.fn().mockResolvedValue({ data: { id: 'p3', name: 'Bot Nova', avatar: 'robot-3', difficulty: 'MEDIUM', enabled: true } }),
    updateProfile: vi.fn().mockImplementation((id, patch) => Promise.resolve({ data: { id, name: 'Bot A', avatar: 'robot-1', difficulty: 'EASY', enabled: true, ...patch } })),
    deleteProfile: vi.fn().mockResolvedValue({ data: { id: 'p2', deleted: false, disabled: true, profile: { id: 'p2', name: 'Bot B', avatar: 'robot-2', difficulty: 'HARD', enabled: false } } }),
    updateConfig: vi.fn(),
    activity: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

describe('RobotAvatar', () => {
  it('renders all 12 keys as svg', () => {
    for (const k of ROBOT_AVATAR_KEYS) {
      const { container, unmount } = renderWithProviders(<RobotAvatar avatar={k} />);
      expect(container.querySelector(`svg[data-avatar="${k}"]`)).toBeInTheDocument();
      unmount();
    }
  });
});

describe('validateRobotName', () => {
  it('checks length and case-insensitive uniqueness', () => {
    const ps = [{ id: 1, name: 'Bot A' }];
    expect(validateRobotName('x', ps)).toMatch(/2-24/);
    expect(validateRobotName('a'.repeat(25), ps)).toMatch(/2-24/);
    expect(validateRobotName(' bot a ', ps)).toMatch(/already used/);
    expect(validateRobotName('Bot A', ps, 1)).toBeNull();
  });
});

describe('robot profile editor', () => {
  it('renames with validation, saves, and toasts', async () => {
    renderWithProviders(<Robots />, { auth: adminState('ADMIN', ['robots.manage']) });
    const input = await screen.findByLabelText('Name for Bot A');
    const save = screen.getByRole('button', { name: 'Save Bot A' });
    expect(save).toBeDisabled();
    await userEvent.clear(input);
    await userEvent.type(input, 'Bot B');
    expect(screen.getByRole('alert')).toHaveTextContent(/already used/);
    expect(save).toBeDisabled();
    await userEvent.clear(input);
    await userEvent.type(input, '  Bot Alpha ');
    expect(save).toBeEnabled();
    await userEvent.click(save);
    await waitFor(() => expect(robotApi.updateProfile).toHaveBeenCalledWith('p1', { name: 'Bot Alpha' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it('avatar picker is keyboard accessible and saves the selection', async () => {
    renderWithProviders(<Robots />, { auth: adminState('ADMIN', ['robots.manage']) });
    await userEvent.click(await screen.findByLabelText('Change avatar for Bot A'));
    const dialog = screen.getByRole('dialog', { name: /Avatar for Bot A/ });
    const radios = within(dialog).getAllByRole('radio');
    expect(radios).toHaveLength(12);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(radios[0]).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(radios[5]).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Save Bot A' }));
    await waitFor(() => expect(robotApi.updateProfile).toHaveBeenCalledWith('p1', { avatar: 'robot-6' }));
  });

  it('Escape closes the picker without changes', async () => {
    renderWithProviders(<Robots />, { auth: adminState('ADMIN', ['robots.manage']) });
    await userEvent.click(await screen.findByLabelText('Change avatar for Bot B'));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('adds a robot and disables a referenced one on delete', async () => {
    const { store } = renderWithProviders(<Robots />, { auth: adminState('ADMIN', ['robots.manage']) });
    await screen.findByLabelText('Name for Bot A');
    await userEvent.type(screen.getByLabelText('New robot name'), 'Bot Nova');
    await userEvent.click(screen.getByRole('button', { name: 'Add robot' }));
    await waitFor(() => expect(robotApi.createProfile).toHaveBeenCalledWith({ name: 'Bot Nova' }));
    await waitFor(() => expect(store.getState().robot.profiles.map((p) => p.name)).toContain('Bot Nova'));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Bot B' }));
    await waitFor(() => expect(store.getState().robot.profiles.find((p) => p.id === 'p2').enabled).toBe(false));
  });

  it('is read-only without robots.manage', async () => {
    renderWithProviders(<Robots />, { auth: adminState('SUPPORT', ['dashboard.view']) });
    await waitFor(() => expect(screen.getAllByText('Bot A').length).toBeGreaterThan(0));
    expect(screen.queryByLabelText('Name for Bot A')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add robot' })).toBeNull();
    expect(screen.queryByLabelText('Change avatar for Bot A')).toBeNull();
  });
});
