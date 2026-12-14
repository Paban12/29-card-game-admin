import api from './axiosInstance';

export const dashboardApi = {
  stats: () => api.get('/admin/dashboard/stats').then((r) => r.data),
  /** days: 7 | 14 | 30 | 90 (backend default 14 when omitted) */
  charts: (days) => api.get('/admin/dashboard/charts', { params: days ? { days } : undefined }).then((r) => r.data),
  recent: () => api.get('/admin/dashboard/recent').then((r) => r.data),
};
