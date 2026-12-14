import { createSlice } from '@reduxjs/toolkit';
import { gamesApi } from '../../api/gamesApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchGames = apiThunk('games/fetchAll', (params) => gamesApi.list(params));
export const fetchActiveGames = apiThunk('games/fetchActive', () => gamesApi.active());
export const fetchGameById = apiThunk('games/fetchOne', (id) => gamesApi.get(id));

const gid = (g) => g?.id || g?.gameId;
const FINISHED = ['COMPLETED', 'CANCELLED', 'GAME_COMPLETED'];

const slice = createSlice({
  name: 'games',
  initialState: { items: [], meta: null, active: [], status: 'idle', error: null, selected: null, selectedStatus: 'idle' },
  reducers: {
    /** socket: activeGameUpdated -> upsert/remove in the active games list */
    activeGameUpdated(state, { payload }) {
      const id = gid(payload);
      if (!id) return;
      const done = FINISHED.includes(payload.status) || FINISHED.includes(payload.phase) || payload.ended === true;
      const i = state.active.findIndex((g) => gid(g) === id);
      if (done) {
        if (i >= 0) state.active.splice(i, 1);
      } else if (i >= 0) state.active[i] = { ...state.active[i], ...payload };
      else state.active.unshift({ ...payload, id });
      if (state.selected && gid(state.selected) === id) {
        state.selected = { ...state.selected, phase: payload.phase ?? state.selected.phase, status: payload.status ?? state.selected.status };
      }
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchGames.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchGames.fulfilled, (s, { payload }) => {
        const { items, meta } = unwrapList(payload);
        s.status = 'succeeded';
        s.items = items;
        s.meta = meta;
      })
      .addCase(fetchGames.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(fetchActiveGames.fulfilled, (s, { payload }) => {
        s.active = unwrapList(payload).items;
      })
      .addCase(fetchGameById.pending, (s) => {
        s.selectedStatus = 'loading';
      })
      .addCase(fetchGameById.fulfilled, (s, { payload }) => {
        s.selectedStatus = 'succeeded';
        s.selected = payload.data;
      })
      .addCase(fetchGameById.rejected, (s) => {
        s.selectedStatus = 'failed';
      });
  },
});

export const { activeGameUpdated } = slice.actions;
export default slice.reducer;
