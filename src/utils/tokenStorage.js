const KEY = 'admin29.session';

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const tokenStorage = {
  load: read,
  getAccess: () => read().accessToken || null,
  getRefresh: () => read().refreshToken || null,
  set: (patch) => localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })),
  clear: () => localStorage.removeItem(KEY),
};
