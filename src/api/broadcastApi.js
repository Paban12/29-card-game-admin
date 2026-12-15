import api from './axiosInstance';

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));

export const broadcastApi = {
  list: (params) => api.get('/admin/broadcasts', { params: clean(params) }).then((r) => r.data),
  users: (q) => api.get('/admin/broadcasts/users', { params: { q } }).then((r) => r.data),
  preview: (audience) => api.post('/admin/broadcasts/preview', { audience }).then((r) => r.data),
  send: (body) => api.post('/admin/broadcasts', body).then((r) => r.data),
  resend: (id) => api.post(`/admin/broadcasts/${id}/resend`).then((r) => r.data),
  remove: (id) => api.delete(`/admin/broadcasts/${id}`).then((r) => r.data),
};
export default broadcastApi;