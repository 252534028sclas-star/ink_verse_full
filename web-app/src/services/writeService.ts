import { apiClient } from './apiClient';
import type { DraftItem } from '../types';

export interface SaveDraftPayload {
  user_id: number;
  title: string;
  description: string;
  content: string;
  image_path?: string | null;
  genre_ids: number[];
}

export const writeService = {
  async getDrafts(userId: number): Promise<DraftItem[]> {
    const { data } = await apiClient.post<{ success: boolean; drafts?: DraftItem[] }>('/get_drafts.php', {
      user_id: userId,
    });
    return data.drafts || [];
  },

  async getDraft(draftId: number): Promise<DraftItem> {
    const { data } = await apiClient.post<{ success: boolean; draft?: DraftItem; message?: string }>('/get_draft.php', {
      draft_id: draftId,
    });
    if (!data.success || !data.draft) {
      throw new Error(data.message || 'Draft not found');
    }
    return data.draft;
  },

  async saveDraft(payload: SaveDraftPayload): Promise<{ draft_id: number; message: string }> {
    const { data } = await apiClient.post<{ success: boolean; draft_id?: number; message?: string }>(
      '/save_draft.php',
      payload
    );
    if (!data.success || !data.draft_id) {
      throw new Error(data.message || 'Failed to save draft');
    }
    return { draft_id: data.draft_id, message: data.message || 'Draft saved' };
  },

  async updateDraft(payload: { id: number; title: string; content: string; genre_ids: number[] }): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/update_draft.php', payload);
    if (!data.success) {
      throw new Error(data.message || 'Failed to update draft');
    }
  },

  async publishStory(storyId: number): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/publish_story.php', {
      story_id: storyId,
    });
    if (!data.success) {
      throw new Error(data.message || 'Failed to publish story');
    }
  },

  async saveChapter(payload: {
    story_id: number;
    chapter_number: number;
    title: string;
    content: string;
  }): Promise<string> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/save_chapter.php', payload);
    if (!data.success) {
      throw new Error(data.message || 'Failed to save chapter');
    }
    return data.message || 'Chapter saved';
  },

  async uploadCoverImage(storyId: number, file: File): Promise<string | null> {
    const form = new FormData();
    form.append('image', file);
    form.append('story_id', String(storyId));
    const { data } = await apiClient.post<{ success?: boolean; image_path?: string; path?: string; message?: string }>(
      '/upload_image.php',
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    if (data && data.success === false) {
      throw new Error(data.message || 'Cover upload failed');
    }
    return data?.image_path || data?.path || null;
  },

  async deleteStory(storyId: number, userId: number): Promise<void> {
    const { data } = await apiClient.post<{ success: boolean; message?: string }>('/delete_story.php', {
      story_id: storyId,
      user_id: userId,
    });
    if (!data.success) {
      throw new Error(data.message || 'Failed to delete story');
    }
  },
};
