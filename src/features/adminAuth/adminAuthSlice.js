import { createSlice } from '@reduxjs/toolkit';
import { adminAuthApi } from '../../api/adminAuthApi';
import { apiThunk } from '../../utils/helpers';
import { tokenStorage } from '../../utils/tokenStorage';

export const loginAdmin = apiThunk('adminAuth/login', async ({ email, password }) => {
  const res = await adminAuthApi.login(email, password);
  const d = res.data || res;
  tokenStorage.set({
    accessToken: d.accessToken,
    refreshToken: d.refreshToken,
    admin: d.admin,
    permissions: d.permissions || [],
  });
  return d;
});

export const logoutAdmin = apiThunk('adminAuth/logout', async () => {
  try {
    await adminAuthApi.logout(tokenStorage.getRefresh());
  } finally {
    tokenStorage.clear();
  }
  return true;
});

const stored = tokenStorage.load();

export const initialAuthState = {
  admin: stored.admin || null,
  permissions: stored.permissions || [],
  accessToken: stored.accessToken || null,
  refreshToken: stored.refreshToken || null,
  status: 'idle',
  error: null,
};

const clear = (state) => {
  state.admin = null;
  state.permissions = [];
  state.accessToken = null;
  state.refreshToken = null;
};

const slice = createSlice({
  name: 'adminAuth',
  initialState: initialAuthState,
  reducers: {
    tokensRefreshed(state, { payload }) {
      state.accessToken = payload.accessToken;
      if (payload.refreshToken) state.refreshToken = payload.refreshToken;
    },
    sessionExpired(state) {
      clear(state);
    },
  },
  extraReducers: (b) => {
    b.addCase(loginAdmin.pending, (s) => {
      s.status = 'loading';
      s.error = null;
    })
      .addCase(loginAdmin.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        s.admin = payload.admin;
        s.permissions = payload.permissions || [];
        s.accessToken = payload.accessToken;
        s.refreshToken = payload.refreshToken;
      })
      .addCase(loginAdmin.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload || 'Login failed';
      })
      .addCase(logoutAdmin.fulfilled, (s) => {
        clear(s);
        s.status = 'idle';
      })
      .addCase(logoutAdmin.rejected, (s) => {
        clear(s);
        s.status = 'idle';
      });
  },
});

export const { tokensRefreshed, sessionExpired } = slice.actions;

export const selectIsAuthenticated = (s) => Boolean(s.adminAuth.accessToken && s.adminAuth.admin);
export const selectCan = (s, permission) => {
  const { admin, permissions } = s.adminAuth;
  if (!admin) return false;
  if (admin.role === 'SUPER_ADMIN') return true;
  if (!permission) return true;
  return permissions.includes(permission);
};

export default slice.reducer;
