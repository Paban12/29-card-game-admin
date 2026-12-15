import axios from 'axios';
import { toast } from 'react-toastify';
import { tokenStorage } from '../utils/tokenStorage';

export const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:4000/api`;

export const SESSION_EXPIRED_KEY = 'admin29.sessionExpired';

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

const handlers = { onTokens: () => {}, onLogout: () => {} };
export const setAuthHandlers = (h) => Object.assign(handlers, h);

let refreshPromise = null;

/** Single-flight refresh: concurrent 401s share one refresh request. */
export const refreshTokens = () => {
  if (!refreshPromise) {
    const refreshToken = tokenStorage.getRefresh();
    if (!refreshToken) return Promise.reject(new Error('No refresh token'));
    refreshPromise = axios
      .post(`${API_URL}/admin/auth/refresh`, { refreshToken })
      .then((res) => {
        const d = res.data?.data || res.data;
        tokenStorage.set({ accessToken: d.accessToken, refreshToken: d.refreshToken || refreshToken });
        handlers.onTokens(d);
        return d.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const normalize = (error) => {
  const status = error.response?.status;
  const data = error.response?.data;
  let message = data?.message || error.message || 'Request failed';
  if (!error.response) message = 'Network error. Is the server running?';
  else if (status === 403) message = data?.message || 'You do not have permission for this action';
  const err = new Error(message);
  err.status = status;
  err.code = data?.code;
  err.errors = data?.errors;
  return err;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const status = error.response?.status;
    const isAuthCall = (original.url || '').includes('/admin/auth/');
    if (status === 401 && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const token = await refreshTokens();
        original.headers = { ...(original.headers || {}), Authorization: `Bearer ${token}` };
        return api(original);
      } catch {
        tokenStorage.clear();
        handlers.onLogout();
        try { sessionStorage.setItem(SESSION_EXPIRED_KEY, '1'); } catch { /* storage unavailable */ }
        return Promise.reject(normalize(error));
      }
    }
    const err = normalize(error);
    const hasFieldErrors = Array.isArray(err.errors) && err.errors.length > 0;
    if (!original.silent && !hasFieldErrors) toast.error(err.message, { toastId: `err-${status}-${err.message}` });
    return Promise.reject(err);
  }
);

export default api;
