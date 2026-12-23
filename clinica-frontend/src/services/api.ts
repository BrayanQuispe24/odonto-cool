import axios, { type InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { logErrorToConsole } from '../utils/errorHandler';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let accessTokenGetter: (() => string | null) | null = null;
let refreshTokenHandler: (() => Promise<string | null>) | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const configureApiAuth = (handlers: {
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string | null>;
  onUnauthorized: () => void;
}) => {
  accessTokenGetter = handlers.getAccessToken;
  refreshTokenHandler = handlers.refreshAccessToken;
  unauthorizedHandler = handlers.onUnauthorized;
};

api.interceptors.request.use((config) => {
  const token = accessTokenGetter ? accessTokenGetter() : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type QueuedRequest = {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((prom) => {
    if (error || !token) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const isAuthBypassUrl = (url?: string): boolean => {
  if (!url) return false;
  return url.includes('/login') || url.includes('/refresh') || url.includes('/logout');
};

// Interceptor de respuesta para renovación transparente con refresh token y manejo de 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthBypassUrl(originalRequest.url)) {
      const hadToken = Boolean(accessTokenGetter?.());

      if (refreshTokenHandler && hadToken) {
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return api(originalRequest);
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const newToken = await refreshTokenHandler();
          if (newToken) {
            processQueue(null, newToken);
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return api(originalRequest);
          }
          processQueue(error, null);
        } catch (refreshError) {
          processQueue(refreshError, null);
        } finally {
          isRefreshing = false;
        }
      }

      const currentPath = window.location.pathname;
      const isPublicRoute = currentPath === '/' || currentPath === '/login';

      if (hadToken) {
        unauthorizedHandler?.();
        if (!isPublicRoute) {
          toast.error('Tu sesión ha expirado o es inválida. Por favor, ingresa nuevamente.');
        }
      }
    }

    logErrorToConsole('API Error', error);
    return Promise.reject(error);
  }
);

export default api;
