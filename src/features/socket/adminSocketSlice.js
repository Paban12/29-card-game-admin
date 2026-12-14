import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'adminSocket',
  initialState: { connected: false, onlinePlayers: 0, onlineList: [], lastEvent: null },
  reducers: {
    socketConnected(state) {
      state.connected = true;
    },
    socketDisconnected(state) {
      state.connected = false;
    },
    onlinePlayersUpdated(state, { payload }) {
      if (typeof payload === 'number') state.onlinePlayers = payload;
      else {
        state.onlinePlayers = payload?.count ?? payload?.online ?? payload?.players?.length ?? state.onlinePlayers;
        if (Array.isArray(payload?.players)) state.onlineList = payload.players;
      }
      state.lastEvent = Date.now();
    },
  },
});

export const { socketConnected, socketDisconnected, onlinePlayersUpdated } = slice.actions;
export default slice.reducer;
