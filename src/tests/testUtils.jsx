import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createAppStore } from '../store/store';
import { initialAuthState } from '../features/adminAuth/adminAuthSlice';

export const adminState = (role = 'ADMIN', permissions = []) => ({
  ...initialAuthState,
  admin: { id: 'a1', email: 'a@x.com', role },
  permissions,
  accessToken: 'tok',
  refreshToken: 'ref',
});

export function renderWithProviders(ui, { route = '/', auth, store } = {}) {
  const s = store || createAppStore(auth ? { adminAuth: auth } : undefined);
  const utils = render(
    <Provider store={s}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </Provider>
  );
  return { store: s, ...utils };
}
