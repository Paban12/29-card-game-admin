import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from './testUtils';

vi.mock('../api/adminAuthApi', () => ({ adminAuthApi: { login: vi.fn(), logout: vi.fn().mockResolvedValue({}) } }));

import { adminAuthApi } from '../api/adminAuthApi';
import Login, { friendlyLoginError, SESSION_EXPIRED_TEXT } from '../pages/Login';
import { SESSION_EXPIRED_KEY } from '../api/axiosInstance';

beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); });

describe('premium login page', () => {
  it('shows the hero and the glass form', () => {
    renderWithProviders(<Login />, { route: '/login' });
    expect(screen.getByRole('heading', { name: '29 Cards Admin' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText(/remember me/i)).toBeInTheDocument();
  });

  it('validates before calling the server', async () => {
    renderWithProviders(<Login />, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(adminAuthApi.login).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.tab();
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
  });

  it('shows a friendly error and a loading state for a wrong password', async () => {
    let reject;
    adminAuthApi.login.mockReturnValue(new Promise((_, r) => { reject = r; }));
    renderWithProviders(<Login />, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('button', { name: /signing in/i })).toBeDisabled();
    reject(new Error('Invalid credentials'));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Incorrect email or password');
    expect(alert).not.toHaveTextContent(/invalid credentials/i);
  });

  it('shows the expired-session notice once', () => {
    sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
    const first = renderWithProviders(<Login />, { route: '/login' });
    expect(screen.getByRole('status')).toHaveTextContent(SESSION_EXPIRED_TEXT);
    expect(sessionStorage.getItem(SESSION_EXPIRED_KEY)).toBeNull();
    first.unmount();
    renderWithProviders(<Login />, { route: '/login' });
    expect(screen.queryByText(SESSION_EXPIRED_TEXT)).not.toBeInTheDocument();
  });

  it('remembers the email only when asked', async () => {
    adminAuthApi.login.mockResolvedValue({ data: { admin: { id: 'a', email: 'a@b.co', role: 'ADMIN' }, accessToken: 'A', refreshToken: 'R', permissions: [] } });
    renderWithProviders(<Login />, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Password'), 'secret1');
    await userEvent.click(screen.getByLabelText(/remember me/i));
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(localStorage.getItem('admin29.rememberEmail')).toBe('a@b.co'));
  });

  it('never leaks raw token errors', () => {
    expect(friendlyLoginError('invalid token')).toBe(SESSION_EXPIRED_TEXT);
    expect(friendlyLoginError('jwt expired')).toBe(SESSION_EXPIRED_TEXT);
    expect(friendlyLoginError('Account locked')).toMatch(/locked/);
    expect(friendlyLoginError('Network error. Is the server running?')).toMatch(/reach the server/);
    expect(friendlyLoginError('boom')).toMatch(/could not sign you in/);
  });
});
