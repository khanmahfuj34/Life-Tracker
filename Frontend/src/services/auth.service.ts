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
import { useAuthStore } from '@/stores/auth.store';

export const authService = {
  async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/register',
      input,
    );
    useAuthStore.getState().setSession(data.data.accessToken, data.data.user);
    return data.data;
  },

  async login(input: LoginInput): Promise<AuthSessionResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
      '/auth/login',
      input,
    );
    useAuthStore.getState().setSession(data.data.accessToken, data.data.user);
    return data.data;
  },

  async refresh(): Promise<AuthSessionResponse | null> {
    try {
      const { data } = await apiClient.post<ApiSuccessResponse<AuthSessionResponse>>(
        '/auth/refresh',
        {},
      );
      useAuthStore.getState().setSession(data.data.accessToken, data.data.user);
      return data.data;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout', {});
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
