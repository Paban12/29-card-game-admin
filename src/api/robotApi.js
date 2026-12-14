import api from './axiosInstance';

export const robotApi = {
  getConfig: () => api.get('/admin/robots/config').then((r) => r.data),
  updateConfig: (data) => api.put('/admin/robots/config', data).then((r) => r.data),
  avatars: () => api.get('/admin/robots/avatars').then((r) => r.data),
  createProfile: (data) => api.post('/admin/robots/profiles', data).then((r) => r.data),
  updateProfile: (id, data) => api.put('/admin/robots/profiles/' + id, data).then((r) => r.data),
  deleteProfile: (id) => api.delete('/admin/robots/profiles/' + id).then((r) => r.data),
  activity: () => api.get('/admin/robots/activity').then((r) => r.data),
};
