import api from './axiosInstance';

export const gamesApi = {
  list: (params) => api.get('/admin/games', { params }).then((r) => r.data),
  active: () => api.get('/admin/games/active').then((r) => r.data),
  get: (id) => api.get(`/admin/games/${id}`).then((r) => r.data),
};
