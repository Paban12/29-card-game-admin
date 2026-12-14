import { createSlice } from '@reduxjs/toolkit';
import { rewardsAdminApi } from '../../api/rewardsAdminApi';
import { apiThunk } from '../../utils/helpers';

export const fetchUserWallet = apiThunk('rewards/userWallet', (id) => rewardsAdminApi.wallet(id));
export const adjustUserWallet = apiThunk('rewards/adjust', async ({ id, amount, reason }) => {
  const res = await rewardsAdminApi.adjust(id, { amount, reason });
  return res.data;
});
export const fetchAchievements = apiThunk('rewards/achievements', () => rewardsAdminApi.achievements());
export const saveAchievement = apiThunk('rewards/saveAchievement', async ({ key, patch }) => {
  const res = await rewardsAdminApi.updateAchievement(key, patch);
  return res.data;
});
export const fetchStoreItems = apiThunk('rewards/storeItems', () => rewardsAdminApi.storeItems());
export const saveStoreItem = apiThunk('rewards/saveStoreItem', async ({ key, patch }) => {
  const res = await rewardsAdminApi.updateStoreItem(key, patch);
  return res.data;
});
export const fetchThemeCatalog = apiThunk('rewards/themes', () => rewardsAdminApi.themes());

const slice = createSlice({
  name: 'rewards',
  initialState: { wallet: null, walletStatus: 'idle', adjusting: false, achievements: [], achStatus: 'idle', saving: null, themes: [], themesStatus: 'idle', storeItems: [], storeStatus: 'idle', storeSaving: null },
  reducers: { clearWallet(s) { s.wallet = null; s.walletStatus = 'idle'; } },
  extraReducers: (b) => {
    b.addCase(fetchUserWallet.pending, (s) => { s.walletStatus = 'loading'; })
      .addCase(fetchUserWallet.fulfilled, (s, { payload }) => { s.walletStatus = 'succeeded'; s.wallet = payload.data; })
      .addCase(fetchUserWallet.rejected, (s) => { s.walletStatus = 'failed'; });
    b.addCase(adjustUserWallet.pending, (s) => { s.adjusting = true; })
      .addCase(adjustUserWallet.fulfilled, (s, { payload }) => {
        s.adjusting = false;
        if (s.wallet) {
          s.wallet.balance = payload.balance;
          s.wallet.transactions = [payload.transaction, ...(s.wallet.transactions || [])];
        }
      })
      .addCase(adjustUserWallet.rejected, (s) => { s.adjusting = false; });
    b.addCase(fetchAchievements.pending, (s) => { s.achStatus = 'loading'; })
      .addCase(fetchAchievements.fulfilled, (s, { payload }) => { s.achStatus = 'succeeded'; s.achievements = payload.data || []; })
      .addCase(fetchAchievements.rejected, (s) => { s.achStatus = 'failed'; });
    b.addCase(saveAchievement.pending, (s, { meta }) => { s.saving = meta.arg.key; })
      .addCase(saveAchievement.fulfilled, (s, { payload }) => {
        s.saving = null;
        const i = s.achievements.findIndex((a) => a.key === payload.key);
        if (i >= 0) s.achievements[i] = payload;
      })
      .addCase(saveAchievement.rejected, (s) => { s.saving = null; });
    b.addCase(fetchStoreItems.pending, (s) => { s.storeStatus = 'loading'; })
      .addCase(fetchStoreItems.fulfilled, (s, { payload }) => { s.storeStatus = 'succeeded'; s.storeItems = payload.data || []; })
      .addCase(fetchStoreItems.rejected, (s) => { s.storeStatus = 'failed'; });
    b.addCase(saveStoreItem.pending, (s, { meta }) => { s.storeSaving = meta.arg.key; })
      .addCase(saveStoreItem.fulfilled, (s, { payload }) => {
        s.storeSaving = null;
        const i = s.storeItems.findIndex((a) => a.key === payload.key);
        if (i >= 0) s.storeItems[i] = payload;
      })
      .addCase(saveStoreItem.rejected, (s) => { s.storeSaving = null; });
    b.addCase(fetchThemeCatalog.pending, (s) => { s.themesStatus = 'loading'; })
      .addCase(fetchThemeCatalog.fulfilled, (s, { payload }) => { s.themesStatus = 'succeeded'; s.themes = payload.data || []; })
      .addCase(fetchThemeCatalog.rejected, (s) => { s.themesStatus = 'failed'; });
  },
});

export const { clearWallet } = slice.actions;
export default slice.reducer;
