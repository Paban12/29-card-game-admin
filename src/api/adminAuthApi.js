import api from './axiosInstance';

export const adminAuthApi = {
  login: (email, password) => api.post('/admin/auth/login', { email, password }, { silent: true }).then((r) => r.data),
  logout: (refreshToken) => api.post('/admin/auth/logout', { refreshToken }, { silent: true }).then((r) => r.data),
};
