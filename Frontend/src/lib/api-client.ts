import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiSuccessResponse, AuthSessionResponse } from '@/shared';
import { getStoredRefreshToken, useAuthStore } from '@/stores/auth.store';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(): Promise<string | null> {
  try {
    const storedRefreshToken = getStoredRefreshToken();
    const response = await axios.post<ApiSuccessResponse<AuthSessionResponse>>(
      `${API_BASE_URL}/auth/refresh`,
      storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
      { withCredentials: true },
    );

    const session = response.data.data;
    useAuthStore.getState().setSession(session.accessToken, session.user, session.refreshToken);
    return session.accessToken;
  } catch (error) {
    const axiosErr = error as AxiosError | undefined;
    const status = axiosErr?.response?.status;
    if (status === 401 || status === 403) {
      useAuthStore.getState().clearSession();
    }
    return null;
  }
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
          refreshPromise = null;
        });
      }

      const nextToken = await refreshPromise;
      if (nextToken) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);
