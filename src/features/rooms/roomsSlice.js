import { createSlice } from '@reduxjs/toolkit';
import { roomsApi } from '../../api/roomsApi';
import { apiThunk, unwrapList } from '../../utils/helpers';

export const fetchRooms = apiThunk('rooms/fetchAll', (params) => roomsApi.list(params));
export const fetchRoomById = apiThunk('rooms/fetchOne', (id) => roomsApi.get(id));
export const roomAction = apiThunk('rooms/action', ({ id, action, body }) => roomsApi.action(id, action, body));

const slice = createSlice({
  name: 'rooms',
  initialState: { items: [], meta: null, status: 'idle', error: null, selected: null, selectedStatus: 'idle', saving: false },
  reducers: {
    /** socket: roomStatusUpdated */
    roomStatusUpdated(state, { payload }) {
      const id = payload?.id || payload?.roomId;
      if (!id) return;
      const i = state.items.findIndex((r) => r.id === id);
      const patch = { ...payload, id };
      delete patch.roomId;
      if (i >= 0) state.items[i] = { ...state.items[i], ...patch };
      if (state.selected?.id === id) state.selected = { ...state.selected, ...patch };
    },
    clearSelectedRoom(state) {
      state.selected = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchRooms.pending, (s) => {
      s.status = 'loading';
    })
      .addCase(fetchRooms.fulfilled, (s, { payload }) => {
        const { items, meta } = unwrapList(payload);
        s.status = 'succeeded';
        s.items = items;
        s.meta = meta;
      })
      .addCase(fetchRooms.rejected, (s, { payload }) => {
        s.status = 'failed';
        s.error = payload;
      })
      .addCase(fetchRoomById.pending, (s) => {
        s.selectedStatus = 'loading';
      })
      .addCase(fetchRoomById.fulfilled, (s, { payload }) => {
        s.selectedStatus = 'succeeded';
        s.selected = payload.data;
      })
      .addCase(fetchRoomById.rejected, (s) => {
        s.selectedStatus = 'failed';
      })
      .addCase(roomAction.pending, (s) => {
        s.saving = true;
      })
      .addCase(roomAction.fulfilled, (s, { payload }) => {
        s.saving = false;
        const room = payload.data;
        if (room?.id) {
          if (s.selected?.id === room.id) s.selected = room;
          const i = s.items.findIndex((r) => r.id === room.id);
          if (i >= 0) s.items[i] = { ...s.items[i], ...room };
        }
      })
      .addCase(roomAction.rejected, (s) => {
        s.saving = false;
      });
  },
});

export const { roomStatusUpdated, clearSelectedRoom } = slice.actions;
export default slice.reducer;
