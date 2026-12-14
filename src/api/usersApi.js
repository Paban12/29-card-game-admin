import api from './axiosInstance';

/** UI sort is `field` / `-field`; the backend expects `field:asc|desc`. */
const toBackendSort = (s) => {
  if (!s) return undefined;
  return s.startsWith('-') ? `${s.slice(1)}:desc` : `${s}:asc`;
};

export const usersApi = {
  list: (params = {}) => api.get('/admin/users', { params: { ...params, sort: toBackendSort(params.sort) } }).then((r) => r.data),
  get: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  update: (id, data) => api.patch(`/admin/users/${id}`, data).then((r) => r.data),
  action: (id, action, body = {}) => api.post(`/admin/users/${id}/${action}`, body).then((r) => r.data),
  sub: (id, kind) => api.get(`/admin/users/${id}/${kind}`).then((r) => r.data),
};
