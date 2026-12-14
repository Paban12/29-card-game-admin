import api from './axiosInstance';

export const settingsApi = {
  get: () => api.get('/admin/settings').then((r) => r.data),
  update: (data) => api.put('/admin/settings', data).then((r) => r.data),
  ruleProfiles: () => api.get('/admin/settings/rule-profiles').then((r) => r.data),
  updateRuleProfiles: (data) => api.put('/admin/settings/rule-profiles', data).then((r) => r.data),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }).then((r) => r.data),
  roles: () => api.get('/admin/roles').then((r) => r.data),
  createRole: (data) => api.post('/admin/roles', data).then((r) => r.data),
  updateRole: (id, data) => api.put(`/admin/roles/${id}`, data).then((r) => r.data),
  permissions: () => api.get('/admin/permissions').then((r) => r.data),
};
