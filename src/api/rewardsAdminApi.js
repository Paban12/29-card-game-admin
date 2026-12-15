import api from './axiosInstance';

export const rewardsAdminApi = {
  wallet: (id, params) => api.get(`/admin/users/${id}/wallet`, { params }).then((r) => r.data),
  adjust: (id, body) => api.post(`/admin/users/${id}/wallet/adjust`, body).then((r) => r.data),
  achievements: () => api.get('/admin/achievements').then((r) => r.data),
  updateAchievement: (key, body) => api.put(`/admin/achievements/${encodeURIComponent(key)}`, body).then((r) => r.data),
  missionTemplates: () => api.get('/admin/missions/templates').then((r) => r.data),
  createMissionTemplate: (body) => api.post('/admin/missions/templates', body).then((r) => r.data),
  updateMissionTemplate: (key, body) => api.put(`/admin/missions/templates/${encodeURIComponent(key)}`, body).then((r) => r.data),
  deleteMissionTemplate: (key) => api.delete(`/admin/missions/templates/${encodeURIComponent(key)}`).then((r) => r.data),
  reorderMissionTemplates: (keys) => api.put('/admin/missions/templates-order', { keys }).then((r) => r.data),
  spinTable: () => api.get('/admin/spin-table').then((r) => r.data),
  updateSpinReward: (key, body) => api.put(`/admin/spin-table/${encodeURIComponent(key)}`, body).then((r) => r.data),
  themes: () => api.get('/admin/themes').then((r) => r.data),
  storeItems: () => api.get('/admin/store/items').then((r) => r.data),
  storeStats: () => api.get('/admin/store/stats').then((r) => r.data),
  updateStoreItem: (key, body) => api.put(`/admin/store/items/${encodeURIComponent(key)}`, body).then((r) => r.data),
};
export default rewardsAdminApi;
