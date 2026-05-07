import axios from 'axios';

export const httpClient = axios.create({
  baseURL: import.meta.env['VITE_API_URL'] ?? 'http://localhost:3000',
  withCredentials: true,
});

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

function flushQueue(token: string | null, error: unknown) {
  pendingQueue.forEach((p) => (token ? p.resolve(token) : p.reject(error)));
  pendingQueue = [];
}

httpClient.interceptors.response.use(
  (res) => res,
  async (error: unknown) => {
    const err = error as import('axios').AxiosError;
    const original = err.config as import('axios').InternalAxiosRequestConfig & { _retry?: boolean };

    if (original.url?.includes('/auth/login')) {
      return Promise.reject(error);
    }

    if (original.url?.includes('/auth/refresh')) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
      return Promise.reject(error);
    }

    if (err.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: (token) => {
            original.headers['Authorization'] = `Bearer ${token}`;
            resolve(httpClient(original));
          },
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await httpClient.post<{ access_token: string }>('/v1/auth/refresh');
      const newToken = data.access_token;
      localStorage.setItem('access_token', newToken);
      httpClient.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      original.headers['Authorization'] = `Bearer ${newToken}`;
      flushQueue(newToken, null);
      return httpClient(original);
    } catch (refreshError) {
      flushQueue(null, refreshError);
      localStorage.removeItem('access_token');
      window.location.href = '/login';
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
