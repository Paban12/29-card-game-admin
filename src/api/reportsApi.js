import api from './axiosInstance';

export const reportsApi = {
  get: (type) => api.get(`/admin/reports/${type}`).then((r) => r.data),
  exportCsv: (type) => api.get(`/admin/reports/${type}/export`, { responseType: 'blob' }).then((r) => r.data),
};
