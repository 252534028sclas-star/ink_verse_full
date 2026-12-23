import { apiClient } from './apiClient';
import type { AuthUser } from '../types';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface SignupPayload {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  status: string;
  message: string;
  user_id?: number;
  username?: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthUser> {
    const { data } = await apiClient.post<AuthResponse>('/login.php', payload);
    if (data.status !== 'success' || !data.user_id) {
      throw new Error(data.message || 'Invalid credentials');
    }
    return {
      user_id: Number(data.user_id),
      username: data.username || payload.username,
    };
  },

  async signup(payload: SignupPayload): Promise<AuthUser> {
    const { data } = await apiClient.post<AuthResponse>('/signup.php', payload);
    if (data.status !== 'success' || !data.user_id) {
      throw new Error(data.message || 'Registration failed');
    }
    return {
      user_id: Number(data.user_id),
      username: data.username || payload.username,
      email: payload.email,
    };
  },

  async requestResetToken(email: string): Promise<{ status: string; message: string; reset_token?: string; expires_in?: number }> {
    const { data } = await apiClient.post('/forgot_password.php', { email });
    return data;
  },

  async confirmPasswordReset(payload: { email?: string; reset_token: string; new_password: string }): Promise<{ status: string; message: string }> {
    const { data } = await apiClient.post('/forgot_password.php', payload);
    return data;
  },

  async saveUserGenres(userId: number, genres: string[]): Promise<{ success?: boolean; status?: string; message?: string }> {
    const { data } = await apiClient.post('/save_user_genres.php', { user_id: userId, genres });
    return data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/logout.php');
    } catch {
      // Clear local state regardless of network response
    }
  },
};
