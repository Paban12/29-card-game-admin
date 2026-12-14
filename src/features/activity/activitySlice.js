import { createSlice } from '@reduxjs/toolkit';
import { settingsApi } from '../../api/settingsApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchAuditLogs = apiThunk('activity/fetchAudit', (params) => settingsApi.auditLogs(params));

const slice = createSlice({
  name: 'activity',
  initialState: { items: [], meta: null, status: 'idle', error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchAuditLogs.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchAuditLogs.fulfilled, (s, { payload }) => {
        const { items, meta } = unwrapList(payload);
        s.status = 'succeeded';
        s.items = items;
        s.meta = meta;
      })
      .addCase(fetchAuditLogs.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      });
  },
});

export default slice.reducer;
