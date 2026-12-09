import { AxiosError } from 'axios';
import {
  ApiSuccessResponse,
  AuthSessionResponse,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
  UserProfile,
} from '@/shared';
import { apiClient } from '@/lib/api-client';
import { clearUserOfflineData } from '@/offline/database';
import {
  getStoredRefreshToken,
  getStoredUserProfile,
  useAuthStore,
} from '@/stores/auth.store';

export const authService = {
  async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const previousUserId = getStoredUserProfile()?.id ?? null;
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/register',
      input,
    );
    if (!previousUserId || previousUserId !== data.data.user.id) {
      await clearUserOfflineData();
    }
    useAuthStore
      .getState()
      .setSession(data.data.accessToken, data.data.user, data.data.refreshToken);
    return data.data;
  },

  async login(input: LoginInput): Promise<AuthSessionResponse> {
    const previousUserId = getStoredUserProfile()?.id ?? null;
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/login',
      input,
    );
    if (!previousUserId || previousUserId !== data.data.user.id) {
      await clearUserOfflineData();
    }
    useAuthStore
      .getState()
      .setSession(data.data.accessToken, data.data.user, data.data.refreshToken);
    return data.data;
  },

  async refresh(): Promise<AuthSessionResponse | null> {
    const storedRefreshToken = getStoredRefreshToken();
    try {
      const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
        '/auth/refresh',
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
      );
      useAuthStore
        .getState()
        .setSession(data.data.accessToken, data.data.user, data.data.refreshToken);
      return data.data;
    } catch (error) {
      const axiosErr = error as AxiosError | undefined;
      const status = axiosErr?.response?.status;
      if (status === 401 || status === 403) {
        useAuthStore.getState().clearSession();
        await clearUserOfflineData();
      } else {
        // Offline or transient network error: preserve cached user profile until connectivity returns
        const cachedUser = getStoredUserProfile();
        if (cachedUser) {
          useAuthStore.getState().setUser(cachedUser);
        }
      }
      return null;
    }
  },

  async logout(): Promise<void> {
    const storedRefreshToken = getStoredRefreshToken();
    try {
      await apiClient.post(
        '/auth/logout',
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
      );
    } catch {
      // Clear local session even if server logout request fails
    } finally {
      useAuthStore.getState().clearSession();
      await clearUserOfflineData();
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await apiClient.post('/auth/logout-all', {});
    } finally {
      useAuthStore.getState().clearSession();
      await clearUserOfflineData();
    }
  },

  async getMe(): Promise<UserProfile> {
    const { data } = await apiClient.get<ApiSuccessResponse<UserProfile>>('/auth/me');
    useAuthStore.getState().setUser(data.data);
    return data.data;
  },

  async updateProfile(input: UpdateProfileInput): Promise<UserProfile> {
    const { data } = await apiClient.patch<ApiSuccessResponse<UserProfile>>(
      '/users/profile',
      input,
    );
    useAuthStore.getState().setUser(data.data);
    return data.data;
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await apiClient.patch('/users/password', input);
  },
};
