import { createSlice } from '@reduxjs/toolkit';
import { reportsApi } from '../../api/reportsApi';
import { apiThunk } from '../../utils/helpers';

export const fetchReport = apiThunk('reports/fetch', async (type) => {
  const res = await reportsApi.get(type);
  return { type, data: res.data };
});

export const exportReport = apiThunk('reports/export', async (type) => {
  const blob = await reportsApi.exportCsv(type);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${type}-report.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return type;
});

const slice = createSlice({
  name: 'reports',
  initialState: { type: 'daily', rows: [], summary: null, status: 'idle', exporting: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchReport.pending, (s, { meta }) => {
      s.status = 'loading';
      s.type = meta.arg;
    })
      .addCase(fetchReport.fulfilled, (s, { payload }) => {
        const d = payload.data;
        s.status = 'succeeded';
        s.rows = Array.isArray(d) ? d : d?.rows || d?.items || [];
        s.summary = Array.isArray(d) ? null : d?.summary || null;
      })
      .addCase(fetchReport.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(exportReport.pending, (s) => {
        s.exporting = true;
      })
      .addCase(exportReport.fulfilled, (s) => {
        s.exporting = false;
      })
      .addCase(exportReport.rejected, (s) => {
        s.exporting = false;
      });
  },
});

export default slice.reducer;
