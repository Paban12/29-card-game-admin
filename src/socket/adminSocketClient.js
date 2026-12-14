import { io } from 'socket.io-client';
import { dashboardUpdated } from '../features/dashboard/dashboardSlice';
import { roomStatusUpdated } from '../features/rooms/roomsSlice';
import { activeGameUpdated } from '../features/games/gamesSlice';
import { robotStatusUpdated } from '../features/robot/robotSlice';
import {
  onlinePlayersUpdated, socketConnected, socketDisconnected,
} from '../features/socket/adminSocketSlice';

export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:4000`;

/** Server event name -> Redux action creator. */
export const EVENT_ACTIONS = {
  dashboardUpdated,
  onlinePlayersUpdated,
  roomStatusUpdated,
  activeGameUpdated,
  robotStatusUpdated,
};

let socket = null;

export const connectAdminSocket = (store, token) => {
  disconnectAdminSocket();
  socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'], reconnection: true });
  socket.on('connect', () => {
    socket.emit('authenticate', { token });
    store.dispatch(socketConnected());
  });
  socket.on('disconnect', () => store.dispatch(socketDisconnected()));
  Object.entries(EVENT_ACTIONS).forEach(([event, creator]) => {
    socket.on(event, (payload) => store.dispatch(creator(payload)));
  });
  return socket;
};

export const disconnectAdminSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};
