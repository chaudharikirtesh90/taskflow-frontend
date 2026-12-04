import axios, { type InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, setAccessToken } from './sessionToken';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api/v1', withCredentials: true });
type SessionResponse = { accessToken: string; user: { _id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'; organization: string } };
let refreshRequest: Promise<SessionResponse> | null = null;
const noRefresh = (url = '') => ['/auth/login', '/auth/register', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password'].some((path) => url.includes(path));

export function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = api.post('/auth/refresh').then((response) => {
      const data = response.data as SessionResponse;
      setAccessToken(data.accessToken);
      window.dispatchEvent(new CustomEvent('taskflow:token', { detail: data }));
      return data;
    }).finally(() => { refreshRequest = null; });
  }
  return refreshRequest;
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
api.interceptors.response.use((response) => response, async (error) => {
  const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  if (error.response?.status !== 401 || !config || config._retried || noRefresh(config.url)) {
    if (error.response?.status === 401 && !noRefresh(config?.url)) window.dispatchEvent(new Event('taskflow:unauthorized'));
    return Promise.reject(error);
  }
  config._retried = true;
  try {
    const session = await refreshSession();
    config.headers.Authorization = 'Bearer ' + session.accessToken;
    return api.request(config);
  } catch (refreshError) {
    setAccessToken(null);
    window.dispatchEvent(new Event('taskflow:unauthorized'));
    return Promise.reject(refreshError);
  }
});
export default api;
