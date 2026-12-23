import api from '../../../services/api';
import type { User } from '../store/authStore';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginApiResponse {
  message: string;
  token: string;
  usuario: User;
  token_type: string;
}

export interface RefreshApiResponse {
  token: string;
  token_type: string;
  usuario: User;
}

export const loginApi = async (credentials: LoginCredentials): Promise<LoginApiResponse> => {
  const response = await api.post<LoginApiResponse>('/login', credentials);
  return response.data;
};

export const refreshTokenApi = async (): Promise<RefreshApiResponse> => {
  const response = await api.post<RefreshApiResponse>('/refresh');
  return response.data;
};

export const fetchMeApi = async (): Promise<User> => {
  const response = await api.get<{ usuario: User }>('/me');
  return response.data.usuario;
};

export const logoutApi = async (token?: string): Promise<void> => {
  try {
    await api.post(
      '/logout',
      {},
      token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
    );
  } catch {
    // Ignore error if token is expired or invalid
  }
};

export interface ResetPasswordPayload {
  email: string;
  code: string;
  password: string;
  password_confirmation: string;
}

export const forgotPasswordApi = async (email: string): Promise<{ message: string }> => {
  const response = await api.post<{ message: string }>('/forgot-password', { email });
  return response.data;
};

export const resetPasswordApi = async (
  payload: ResetPasswordPayload
): Promise<{ message: string }> => {
  const response = await api.post<{ message: string }>('/reset-password', payload);
  return response.data;
};
