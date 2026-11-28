import axios from 'axios';

// All backend config lives here so the rest of the app never touches
// localStorage directly.
const KEYS = {
  base: 'pmApiBase',
  access: 'pmAccess',
  refresh: 'pmRefresh',
  user: 'pmUser',
};

export function getApiBase() {
  return (localStorage.getItem(KEYS.base) || import.meta.env.VITE_DEFAULT_API_BASE || '').replace(/\/+$/, '');
}
export function setApiBase(url) {
  localStorage.setItem(KEYS.base, (url || '').trim().replace(/\/+$/, ''));
}
export function getTokens() {
  return { access: localStorage.getItem(KEYS.access), refresh: localStorage.getItem(KEYS.refresh) };
}
export function setTokens(access, refresh) {
  if (access) localStorage.setItem(KEYS.access, access);
  if (refresh) localStorage.setItem(KEYS.refresh, refresh);
}
export function clearAuth() {
  localStorage.removeItem(KEYS.access);
  localStorage.removeItem(KEYS.refresh);
  localStorage.removeItem(KEYS.user);
}
export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.user) || 'null');
  } catch {
    return null;
  }
}
export function setStoredUser(user) {
  localStorage.setItem(KEYS.user, JSON.stringify(user));
}

const client = axios.create();

// Base URL + auth header are injected per-request because the user can
// change the API base URL at any time from the top bar.
client.interceptors.request.use((config) => {
  config.baseURL = getApiBase();
  const { access } = getTokens();
  if (access && config.auth !== false) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

// On a 401, try exactly one silent refresh before giving up and sending
// the user back to the login screen.
client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const status = error.response ? error.response.status : null;

    if (status === 401 && !original._retried && original.auth !== false) {
      original._retried = true;
      const { refresh } = getTokens();
      if (!refresh) {
        clearAuth();
        window.location.hash = '#/login';
        return Promise.reject(error);
      }
      try {
        const base = getApiBase();
        const { data } = await axios.post(`${base}/api/auth/refresh/`, { refresh });
        setTokens(data.access, null);
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${data.access}`;
        return client(original);
      } catch (refreshErr) {
        clearAuth();
        window.location.hash = '#/login';
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default client;
