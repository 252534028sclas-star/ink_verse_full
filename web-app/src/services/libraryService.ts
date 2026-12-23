import { apiClient } from './apiClient';
import type { LibraryStatus, StorySummary } from '../types';

export const libraryService = {
  async getLibrary(userId: number, status: LibraryStatus): Promise<StorySummary[]> {
    const { data } = await apiClient.post<{ success: boolean; items?: StorySummary[]; message?: string }>(
      '/get_library.php',
      { user_id: userId, status }
    );
    if (!data.success) {
      throw new Error(data.message || 'Failed to load library');
    }
    return data.items || [];
  },

  async saveToLibrary(userId: number, storyId: number, status: LibraryStatus): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/save_to_library.php', {
      user_id: userId,
      story_id: storyId,
      status,
    });
    if (!data.success) {
      throw new Error(data.message || 'Could not save to library');
    }
    return data.message || 'Library updated';
  },

  async removeFromLibrary(libraryId: number): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/remove_from_library.php', {
      library_id: libraryId,
    });
    if (!data.success) {
      throw new Error(data.message || 'Could not remove from library');
    }
  },
};
