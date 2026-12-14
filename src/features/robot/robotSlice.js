import { createSlice } from '@reduxjs/toolkit';
import { robotApi } from '../../api/robotApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const DEFAULT_ROBOT_CONFIG = {
  enabled: true,
  waitSeconds: 30,
  defaultDifficulty: 'MEDIUM',
  thinkMinMs: 800,
  thinkMaxMs: 2000,
  names: [],
};

/** Fields the backend accepts on PUT /admin/robots/config. */
export const ROBOT_FIELDS = ['enabled', 'waitSeconds', 'thinkMinMs', 'thinkMaxMs', 'defaultDifficulty'];

export const fetchRobotConfig = apiThunk('robot/fetchConfig', async () => {
  const [c, a] = await Promise.all([robotApi.getConfig(), robotApi.activity().catch(() => ({ data: [] }))]);
  return { config: c.data?.config || c.data, profiles: c.data?.profiles || [], activity: unwrapList(a).items };
});
export const saveRobotConfig = apiThunk('robot/saveConfig', (data) => robotApi.updateConfig(data));

export const FALLBACK_AVATARS = Array.from({ length: 12 }, (_, i) => `robot-${i + 1}`);
export const NAME_MIN = 2;
export const NAME_MAX = 24;

/** Returns an error message for a robot display name, or null when valid. profiles is checked for case-insensitive duplicates. */
export function validateRobotName(name, profiles = [], exceptId = null) {
  const n = String(name ?? '').trim();
  if (n.length < NAME_MIN || n.length > NAME_MAX) return `Name must be ${NAME_MIN}-${NAME_MAX} characters`;
  if (profiles.some((p) => p.id !== exceptId && String(p.name).toLowerCase() === n.toLowerCase())) return 'Name is already used by another robot';
  return null;
}

export const fetchRobotAvatars = apiThunk('robot/fetchAvatars', async () => {
  const r = await robotApi.avatars();
  return r.data?.avatars || r.avatars || [];
});
export const createRobotProfile = apiThunk('robot/createProfile', async (data) => (await robotApi.createProfile(data)).data);
export const updateRobotProfile = apiThunk('robot/updateProfile', async ({ id, patch }) => (await robotApi.updateProfile(id, patch)).data);
export const deleteRobotProfile = apiThunk('robot/deleteProfile', async (id) => (await robotApi.deleteProfile(id)).data);

const slice = createSlice({
  name: 'robot',
  initialState: { config: DEFAULT_ROBOT_CONFIG, profiles: [], avatars: FALLBACK_AVATARS, activity: [], status: 'idle', saving: false, error: null, liveStatus: null },
  reducers: {
    /** socket: robotStatusUpdated */
    robotStatusUpdated(state, { payload }) {
      if (!payload) return;
      state.liveStatus = payload;
      if (typeof payload.enabled === 'boolean') state.config.enabled = payload.enabled;
      if (payload.activity) state.activity = [payload.activity, ...state.activity].slice(0, 100);
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchRobotConfig.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchRobotConfig.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        s.config = { ...DEFAULT_ROBOT_CONFIG, ...(payload.config || {}) };
        s.profiles = payload.profiles;
        s.activity = payload.activity;
      })
      .addCase(fetchRobotConfig.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(saveRobotConfig.pending, (s) => {
        s.saving = true;
      })
      .addCase(saveRobotConfig.fulfilled, (s, { payload, meta }) => {
        s.saving = false;
        s.config = { ...s.config, ...meta.arg, ...(payload.data || {}) };
      })
      .addCase(saveRobotConfig.rejected, (s) => {
        s.saving = false;
      })
      .addCase(fetchRobotAvatars.fulfilled, (s, { payload }) => {
        if (payload.length) s.avatars = payload;
      })
      .addCase(createRobotProfile.fulfilled, (s, { payload }) => {
        if (payload && !s.profiles.some((p) => p.id === payload.id)) s.profiles.push(payload);
        if (payload?.enabled) s.config.names = [...(s.config.names || []), payload.name];
      })
      .addCase(updateRobotProfile.fulfilled, (s, { payload }) => {
        if (!payload) return;
        s.profiles = s.profiles.map((p) => (p.id === payload.id ? { ...p, ...payload } : p));
        s.config.names = s.profiles.filter((p) => p.enabled).map((p) => p.name);
      })
      .addCase(deleteRobotProfile.fulfilled, (s, { payload }) => {
        if (!payload) return;
        if (payload.deleted) s.profiles = s.profiles.filter((p) => p.id !== payload.id);
        else if (payload.profile) s.profiles = s.profiles.map((p) => (p.id === payload.id ? payload.profile : p));
        s.config.names = s.profiles.filter((p) => p.enabled).map((p) => p.name);
      });
  },
});

export const { robotStatusUpdated } = slice.actions;
export default slice.reducer;
