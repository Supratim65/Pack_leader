import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';

export const AUTH_TOKEN_KEY = 'packleader_auth_token';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawApiBase
  ? rawApiBase.endsWith('/api')
    ? rawApiBase
    : `${rawApiBase}/api`
  : '/api';

/**
 * Axios API client configured for Web.
 * Uses VITE_API_URL in production (Vercel -> Render) or /api Vite proxy locally.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractApiErrorMessage(err: unknown, fallback = 'Request failed'): string {
  const axiosErr = err as AxiosError<{ error?: string; message?: string }>;
  const serverMsg = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message;
  if (serverMsg) return serverMsg;
  if (axiosErr?.code === 'ECONNABORTED') {
    return 'Server is waking up — please try again in a few seconds.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/**
 * Request interceptor: attach auth token from localStorage if available.
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    try {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('[API] Could not access localStorage:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response interceptor: handle 401 and other errors.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.warn('[API] 401 Unauthorized — clearing stale token');
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return Promise.reject(error);
  }
);
