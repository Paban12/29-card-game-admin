import { createSlice } from '@reduxjs/toolkit';

const PREFS_KEY = 'admin29.notificationPrefs';
const MAX_ITEMS = 30;
export const DEFAULT_PREFS = { dashboard: true, rooms: true, games: true, robots: true };

const loadPrefs = () => {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_PREFS };
  }
};

const short = (v) => String(v || '').slice(0, 8);

/** Turns one admin socket event into a feed entry (or null when nothing meaningful arrived). */
export const describeEvent = (kind, p = {}) => {
  switch (kind) {
    case 'rooms': {
      const who = p.name || p.code || short(p.id || p.roomId);
      return { title: who ? `Room ${who}` : 'Room update', detail: p.status ? `Status: ${p.status}` : 'Room status changed' };
    }
    case 'games': {
      const id = short(p.id || p.gameId);
      return { title: id ? `Game ${id}` : 'Game update', detail: p.phase || p.status ? `Phase: ${p.phase || p.status}` : 'Active game updated' };
    }
    case 'robots':
      return { title: 'Robots', detail: typeof p.enabled === 'boolean' ? `Robots ${p.enabled ? 'enabled' : 'disabled'}` : 'Robot status updated' };
    default:
      return { title: 'Dashboard', detail: 'Live statistics refreshed' };
  }
};

const KIND_BY_ACTION = {
  'dashboard/dashboardUpdated': 'dashboard',
  'rooms/roomStatusUpdated': 'rooms',
  'games/activeGameUpdated': 'games',
  'robot/robotStatusUpdated': 'robots',
};

let counter = 0;

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [], unread: 0, prefs: loadPrefs() },
  reducers: {
    markAllRead(state) {
      state.unread = 0;
      state.items.forEach((i) => { i.read = true; });
    },
    clearNotifications(state) {
      state.items = [];
      state.unread = 0;
    },
    setNotificationPref(state, { payload }) {
      state.prefs = { ...state.prefs, [payload.key]: Boolean(payload.value) };
      try { localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs)); } catch { /* storage unavailable */ }
    },
  },
  extraReducers: (b) => {
    b.addMatcher(
      (a) => a.type in KIND_BY_ACTION,
      (state, action) => {
        const kind = KIND_BY_ACTION[action.type];
        if (state.prefs[kind] === false) return;
        const entry = { id: ++counter, kind, at: Date.now(), read: false, ...describeEvent(kind, action.payload || {}) };
        // Dashboard refreshes fire often: keep a single, latest entry on top.
        if (kind === 'dashboard' && state.items[0]?.kind === 'dashboard') {
          if (state.items[0].read) state.unread += 1;
          state.items[0] = entry;
          return;
        }
        state.items = [entry, ...state.items].slice(0, MAX_ITEMS);
        state.unread += 1;
      }
    );
  },
});

export const { markAllRead, clearNotifications, setNotificationPref } = slice.actions;
export default slice.reducer;
