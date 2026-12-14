import { createSlice } from '@reduxjs/toolkit';
import { settingsApi } from '../../api/settingsApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchSettings = apiThunk('settings/fetch', async () => {
  const [s, p] = await Promise.all([settingsApi.get(), settingsApi.ruleProfiles().catch(() => ({ data: [] }))]);
  return { settings: s.data, profiles: unwrapList(p).items };
});
/** Save the default rule profile: PUT /admin/settings/rule-profiles {id,name,isDefault,config}. */
export const saveRuleProfile = apiThunk('settings/saveRuleProfile', (profile) => settingsApi.updateRuleProfiles(profile));
export const saveSettings = apiThunk('settings/save', (data) => settingsApi.update(data));

const slice = createSlice({
  name: 'settings',
  initialState: { values: {}, profiles: [], status: 'idle', saving: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchSettings.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchSettings.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        s.values = payload.settings || {};
        s.profiles = payload.profiles;
      })
      .addCase(fetchSettings.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(saveSettings.pending, (s) => {
        s.saving = true;
      })
      .addCase(saveSettings.fulfilled, (s, { payload, meta }) => {
        s.saving = false;
        s.values = { ...s.values, ...(payload.data || meta.arg) };
      })
      .addCase(saveRuleProfile.pending, (s) => {
        s.saving = true;
      })
      .addCase(saveRuleProfile.fulfilled, (s, { payload }) => {
        s.saving = false;
        const row = payload?.data || payload;
        if (row?.id) s.profiles = s.profiles.map((p) => (p.id === row.id ? { ...p, ...row } : p));
      })
      .addCase(saveRuleProfile.rejected, (s) => {
        s.saving = false;
      })
      .addCase(saveSettings.rejected, (s) => {
        s.saving = false;
      });
  },
});

export default slice.reducer;
