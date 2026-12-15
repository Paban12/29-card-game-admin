import api from './axiosInstance';

/** UI sort is `field` / `-field`; the backend expects `field:asc|desc`. */
export const sortParam = (s) => (!s ? undefined : s.startsWith('-') ? `${s.slice(1)}:desc` : `${s}:asc`);

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));
const list = (path) => (params) => api.get(path, { params: clean({ ...params, sort: sortParam(params?.sort) }) }).then((r) => r.data);

export const historyApi = {
  games: list('/admin/history/games'),
  game: (id) => api.get(`/admin/history/games/${id}`).then((r) => r.data),
  coins: list('/admin/history/coins'),
  purchases: list('/admin/history/purchases'),
  robots: list('/admin/history/robots'),
  audit: list('/admin/audit-logs'),
  timeline: (userId, params) => api.get(`/admin/users/${userId}/timeline`, { params: clean(params) }).then((r) => r.data),
  insights: () => api.get('/admin/dashboard/insights').then((r) => r.data),
  broadcast: (data) => api.post('/admin/broadcast', data).then((r) => r.data),
  health: () => api.get('/health', { silent: true }).then((r) => r.data),
};

/** Fetch every page of a list (100 per page) up to `cap` rows, for CSV export of the current filtered view. */
export async function fetchAllRows(fetcher, params, cap = 2000) {
  const rows = [];
  let page = 1;
  for (;;) {
    // eslint-disable-next-line no-await-in-loop
    const res = await fetcher({ ...params, page, limit: 100 });
    const items = Array.isArray(res?.data) ? res.data : res?.data?.items || [];
    rows.push(...items);
    const total = res?.meta?.total ?? items.length;
    if (!items.length || rows.length >= total || rows.length >= cap) break;
    page += 1;
  }
  return rows.slice(0, cap);
}

export default historyApi;
