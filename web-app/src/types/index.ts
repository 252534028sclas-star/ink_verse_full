export interface AuthUser {
  user_id: number;
  username: string;
  email?: string;
  profile_image_url?: string;
}

export interface StorySummary {
  id: number;
  title: string;
  author?: string;
  genre?: string;
  description?: string;
  subtitle?: string;
  cover_image?: string | null;
  cover_image_url?: string | null;
  status?: string;
  reads?: number;
  likes?: number;
  created_at?: string;
  story_id?: number;
  library_id?: number;
  story_status?: string;
}

export interface HomepageData {
  top_picks: StorySummary[];
  continue_reading: StorySummary[];
  recommended: StorySummary[];
}

export interface StoryDetails {
  id: number;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  content?: string | null;
  reads: number;
  likes: number;
  created_at?: string;
  author?: string;
  cover_image?: string | null;
}

export interface ChapterItem {
  id: number;
  chapter_number: number;
  title: string;
}

export interface ChapterContent {
  title: string;
  content: string;
}

export interface DraftItem {
  id: number;
  title: string;
  description?: string;
  content?: string;
  cover_image?: string | null;
  author?: string;
  created_at?: string;
}

export interface ProfileData {
  id: number;
  username: string;
  email: string;
  profile_image_url?: string;
}

export type LibraryStatus = 'current' | 'saved' | 'completed';

export interface GenreOption {
  id: number;
  name: string;
}

export const GENRE_OPTIONS: GenreOption[] = [
  { id: 1, name: 'Fantasy' },
  { id: 2, name: 'Romance' },
  { id: 3, name: 'Mystery' },
  { id: 4, name: 'Sci-Fi' },
  { id: 5, name: 'Thriller' },
  { id: 6, name: 'Drama' },
  { id: 7, name: 'Horror' },
  { id: 8, name: 'Adventure' },
];
