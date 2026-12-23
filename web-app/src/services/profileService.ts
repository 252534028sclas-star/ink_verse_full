import { apiClient } from './apiClient';
import type { ProfileData, StorySummary } from '../types';

export const profileService = {
  async getProfile(userId: number): Promise<ProfileData> {
    const { data } = await apiClient.post<{ success: boolean; data?: ProfileData; message?: string }>(
      '/profile.php',
      { user_id: userId }
    );
    if (!data.success || !data.data) {
      throw new Error(data.message || 'Failed to load profile');
    }
    return data.data;
  },

  async getUserStories(userId: number): Promise<StorySummary[]> {
    const { data } = await apiClient.post<{ success: boolean; stories?: StorySummary[] }>('/get_user_stories.php', {
      user_id: userId,
    });
    return data.stories || [];
  },

  async updateProfile(userId: number, username: string, email: string): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/update_profile.php', {
      user_id: userId,
      username,
      email,
    });
    if (!data.success) {
      throw new Error(data.message || 'Failed to update profile');
    }
  },

  async updateProfileImage(userId: number, file: File): Promise<string | null> {
    const form = new FormData();
    form.append('user_id', String(userId));
    form.append('profile_image', file);
    const { data } = await apiClient.post<{ success: boolean; image_url?: string; message?: string }>(
      '/update_profile_image.php',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to upload profile picture');
    }
    return data.image_url || null;
  },
};
