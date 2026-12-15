import api from './axiosInstance';

export const staffApi = {
  list: () => api.get('/admin/staff').then((r) => r.data),
  matrix: () => api.get('/admin/staff/matrix').then((r) => r.data),
  create: (body) => api.post('/admin/staff', body).then((r) => r.data),
  update: (id, body) => api.put(`/admin/staff/${id}`, body).then((r) => r.data),
  deactivate: (id) => api.post(`/admin/staff/${id}/deactivate`).then((r) => r.data),
  activate: (id) => api.post(`/admin/staff/${id}/activate`).then((r) => r.data),
  resetPassword: (id, password) => api.post(`/admin/staff/${id}/reset-password`, { password }).then((r) => r.data),
};
export default staffApi;