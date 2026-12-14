import { createSlice } from '@reduxjs/toolkit';
import { dashboardApi } from '../../api/dashboardApi';
import { apiThunk } from '../../utils/helpers';

/** Backend charts are column-oriented ({labels, registrations[], ...}); convert to row series for recharts. */
export const toSeries = (c = {}) => {
  const labels = Array.isArray(c.labels) ? c.labels : [];
  const series = (key, name) => labels.map((date, i) => ({ date: String(date).slice(5), [name]: Number(c[key]?.[i]) || 0 }));
  const has = (key) => Array.isArray(c[key]);
  const multi = (spec) => labels.map((date, i) => ({ date: String(date).slice(5), ...Object.fromEntries(spec.map(([name, key]) => [name, Number(c[key]?.[i]) || 0])) }));
  return {
    registrations: series('registrations', 'registrations'),
    games: series('games', 'games'),
    robotActions: series('robotActions', 'robotActions'),
    // only built from series the API really returned (never invented)
    completedVsAbandoned: has('completedGames') && has('abandonedGames') ? multi([['completed', 'completedGames'], ['abandoned', 'abandonedGames']]) : [],
    activity: has('completedGames') && has('abandonedGames') ? multi([['started', 'games'], ['completed', 'completedGames'], ['abandoned', 'abandonedGames']]) : [],
    rooms: has('rooms') ? series('rooms', 'rooms') : [],
    days: Number(c.days) || labels.length || 0,
  };
};

export const fetchCharts = apiThunk('dashboard/fetchCharts', async (days) => {
  const res = await dashboardApi.charts(days);
  return { days, charts: toSeries(res.data) };
});

export const fetchDashboard = apiThunk('dashboard/fetch', async (days) => {
  const [stats, charts, recent] = await Promise.all([
    dashboardApi.stats(),
    dashboardApi.charts(days),
    dashboardApi.recent(),
  ]);
  return { stats: stats.data, charts: toSeries(charts.data), recent: recent.data };
});

const slice = createSlice({
  name: 'dashboard',
  initialState: { stats: {}, charts: {}, chartRange: 14, chartsStatus: 'idle', recent: [], recentUsers: [], status: 'idle', error: null, lastUpdated: null },
  reducers: {
    /** socket: dashboardUpdated -> merge live stats / recent activity */
    dashboardUpdated(state, { payload }) {
      if (!payload) return;
      const stats = payload.stats || payload;
      const { recent, charts, ...rest } = stats;
      state.stats = { ...state.stats, ...(payload.stats ? payload.stats : rest) };
      if (payload.activity) state.recent = [payload.activity, ...state.recent].slice(0, 20);
      if (Array.isArray(recent)) state.recent = recent;
      if (payload.charts) state.charts = { ...state.charts, ...payload.charts };
      state.lastUpdated = Date.now();
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchCharts.pending, (s, { meta }) => {
      s.chartsStatus = 'loading';
      if (meta.arg) s.chartRange = meta.arg;
    })
      .addCase(fetchCharts.fulfilled, (s, { payload }) => {
        s.chartsStatus = 'succeeded';
        s.charts = payload.charts;
      })
      .addCase(fetchCharts.rejected, (s) => {
        s.chartsStatus = 'failed';
      })
      .addCase(fetchDashboard.pending, (s) => {
        s.status = 'loading';
      })
      .addCase(fetchDashboard.fulfilled, (s, { payload }) => {
        s.status = 'succeeded';
        s.stats = { ...s.stats, ...(payload.stats || {}) };
        s.charts = payload.charts || {};
        s.recent = Array.isArray(payload.recent) ? payload.recent : payload.recent?.activity || [];
        s.recentUsers = payload.recent?.users || [];
        s.lastUpdated = Date.now();
      })
      .addCase(fetchDashboard.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addMatcher(
        (a) => a.type === 'adminSocket/onlinePlayersUpdated',
        (s, { payload }) => {
          const n = typeof payload === 'number' ? payload : payload?.count ?? payload?.online;
          if (typeof n === 'number') s.stats.onlinePlayers = n;
        }
      );
  },
});

export const { dashboardUpdated } = slice.actions;
export default slice.reducer;
