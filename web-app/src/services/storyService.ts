import { apiClient } from './apiClient';
import type { ChapterContent, ChapterItem, HomepageData, StoryDetails, StorySummary } from '../types';

export const storyService = {
  async getHomepage(userId: number): Promise<HomepageData> {
    const { data } = await apiClient.get<{ success: boolean; homepage: HomepageData }>('/get_homepage.php', {
      params: { user_id: userId },
    });
    if (!data.success || !data.homepage) {
      throw new Error('Failed to load homepage feed');
    }
    return data.homepage;
  },

  async searchBooks(search: string, genre = 'All'): Promise<StorySummary[]> {
    const { data } = await apiClient.post<{ success: boolean; books: StorySummary[] }>('/search_books.php', {
      search,
      genre,
    });
    return data.books || [];
  },

  async getStoryDetails(storyId: number): Promise<StoryDetails> {
    const { data } = await apiClient.post<{ success: boolean; story?: StoryDetails; message?: string }>(
      '/get_story_details.php',
      { story_id: storyId }
    );
    if (!data.success || !data.story) {
      throw new Error(data.message || 'Story not found');
    }
    return data.story;
  },

  async getChapters(storyId: number): Promise<ChapterItem[]> {
    const { data } = await apiClient.post<{ success: boolean; chapters?: ChapterItem[] }>('/get_chapters.php', {
      story_id: storyId,
    });
    return data.chapters || [];
  },

  async getChapterContent(chapterId: number): Promise<ChapterContent> {
    const { data } = await apiClient.post<{ success: boolean; chapter?: ChapterContent; message?: string }>(
      '/get_chapter_content.php',
      { chapter_id: chapterId }
    );
    if (!data.success || !data.chapter) {
      throw new Error(data.message || 'Chapter not found');
    }
    return data.chapter;
  },

  async incrementReads(storyId: number): Promise<void> {
    try {
      await apiClient.post('/increment_reads.php', { story_id: storyId });
    } catch {
      // Non-blocking telemetry
    }
  },
};
