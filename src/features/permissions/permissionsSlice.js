import { createSlice } from '@reduxjs/toolkit';
import { settingsApi } from '../../api/settingsApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchRoles = apiThunk('permissions/fetch', async () => {
  const [r, p] = await Promise.all([settingsApi.roles(), settingsApi.permissions()]);
  return { roles: unwrapList(r).items, permissions: unwrapList(p).items };
});
export const createRole = apiThunk('permissions/create', (data) => settingsApi.createRole(data));
export const updateRole = apiThunk('permissions/update', ({ id, data }) => settingsApi.updateRole(id, data));

const slice = createSlice({
  name: 'permissions',
  initialState: { roles: [], permissions: [], status: 'idle', saving: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchRoles.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchRoles.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        s.roles = payload.roles;
        s.permissions = payload.permissions;
      })
      .addCase(fetchRoles.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(createRole.pending, (s) => {
        s.saving = true;
      })
      .addCase(createRole.fulfilled, (s, { payload }) => {
        s.saving = false;
        if (payload.data) s.roles.push(payload.data);
      })
      .addCase(createRole.rejected, (s) => {
        s.saving = false;
      })
      .addCase(updateRole.pending, (s) => {
        s.saving = true;
      })
      .addCase(updateRole.fulfilled, (s, { payload, meta }) => {
        s.saving = false;
        const i = s.roles.findIndex((r) => r.id === meta.arg.id);
        if (i >= 0) s.roles[i] = { ...s.roles[i], ...meta.arg.data, ...(payload.data || {}) };
      })
      .addCase(updateRole.rejected, (s) => {
        s.saving = false;
      });
  },
});

export default slice.reducer;
