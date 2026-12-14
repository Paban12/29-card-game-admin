import { createSlice } from '@reduxjs/toolkit';
import { usersApi } from '../../api/usersApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchUsers = apiThunk('users/fetchAll', (params) => usersApi.list(params));
export const fetchUserById = apiThunk('users/fetchOne', (id) => usersApi.get(id));
export const updateUser = apiThunk('users/update', ({ id, data }) => usersApi.update(id, data));
export const userAction = apiThunk('users/action', ({ id, action, body }) => usersApi.action(id, action, body));
export const fetchUserSub = apiThunk('users/sub', async ({ id, kind }) => {
  const res = await usersApi.sub(id, kind);
  return { kind, ...unwrapList(res) };
});

/** Backend nests displayName/avatar/stats under user.profile; expose them flat for the UI. */
export const flattenUser = (u) => {
  if (!u || !u.profile) return u;
  const { profile, ...rest } = u;
  return { ...profile, ...rest, profile };
};

const patchUser = (state, user) => {
  if (!user || !user.id) return;
  if (state.selected?.id === user.id) state.selected = { ...state.selected, ...user };
  const i = state.items.findIndex((u) => u.id === user.id);
  if (i >= 0) state.items[i] = { ...state.items[i], ...user };
};

const slice = createSlice({
  name: 'users',
  initialState: {
    items: [], meta: null, status: 'idle', error: null,
    selected: null, selectedStatus: 'idle',
    sub: { games: [], logins: [], activity: [], devices: [] }, subStatus: 'idle',
    saving: false,
  },
  reducers: {
    clearSelected(state) {
      state.selected = null;
      state.sub = { games: [], logins: [], activity: [], devices: [] };
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchUsers.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchUsers.fulfilled, (s, { payload }) => {
        const { items, meta } = unwrapList(payload);
        s.status = 'succeeded';
        s.items = items.map(flattenUser);
        s.meta = meta;
      })
      .addCase(fetchUsers.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(fetchUserById.pending, (s) => {
        s.selectedStatus = 'loading';
      })
      .addCase(fetchUserById.fulfilled, (s, { payload }) => {
        s.selectedStatus = 'succeeded';
        s.selected = flattenUser(payload.data);
      })
      .addCase(fetchUserById.rejected, (s) => {
        s.selectedStatus = 'failed';
      })
      .addCase(fetchUserSub.pending, (s) => {
        s.subStatus = 'loading';
      })
      .addCase(fetchUserSub.fulfilled, (s, { payload }) => {
        s.subStatus = 'succeeded';
        s.sub[payload.kind] = payload.items;
      })
      .addCase(fetchUserSub.rejected, (s) => {
        s.subStatus = 'failed';
      })
      .addCase(updateUser.pending, (s) => {
        s.saving = true;
      })
      .addCase(updateUser.fulfilled, (s, { payload }) => {
        s.saving = false;
        patchUser(s, flattenUser(payload.data));
      })
      .addCase(updateUser.rejected, (s) => {
        s.saving = false;
      })
      .addCase(userAction.pending, (s) => {
        s.saving = true;
      })
      .addCase(userAction.fulfilled, (s, { payload, meta }) => {
        s.saving = false;
        const { id, action } = meta.arg;
        const status = { activate: 'ACTIVE', deactivate: 'INACTIVE', block: 'BLOCKED', unblock: 'ACTIVE' }[action];
        patchUser(s, { ...(payload.data && payload.data.id ? payload.data : {}), id, ...(status ? { status } : {}) });
      })
      .addCase(userAction.rejected, (s) => {
        s.saving = false;
      });
  },
});

export const { clearSelected } = slice.actions;
export default slice.reducer;
