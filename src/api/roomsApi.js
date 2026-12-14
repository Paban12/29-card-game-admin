import api from './axiosInstance';

export const roomsApi = {
  list: (params) => api.get('/admin/rooms', { params }).then((r) => r.data),
  get: (id) => api.get(`/admin/rooms/${id}`).then((r) => r.data),
  action: (id, action, body = {}) => api.post(`/admin/rooms/${id}/${action}`, body).then((r) => r.data),
};
