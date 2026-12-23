import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, LogOut, Trash2, User as UserIcon } from 'lucide-react';
import { profileService } from '../services/profileService';
import { writeService } from '../services/writeService';
import { getApiErrorMessage } from '../services/apiClient';
import { resolveMediaUrl } from '../utilities/media';
import type { ProfileData, StorySummary } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { StoryCard } from '../components/StoryCard';
import { Button } from '../components/ui/Button';

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stories, setStories] = useState<StorySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user?.user_id) return;
    setLoading(true);
    try {
      const [p, s] = await Promise.all([
        profileService.getProfile(user.user_id),
        profileService.getUserStories(user.user_id),
      ]);
      setProfile(p);
      setStories(s);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load profile'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.user_id, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteStory = async (storyId: number) => {
    if (!user?.user_id) return;
    try {
      await writeService.deleteStory(storyId, user.user_id);
      setStories((prev) => prev.filter((s) => Number(s.id) !== Number(storyId)));
      showToast('Story deleted', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete story'), 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const avatarUrl = resolveMediaUrl(profile?.profile_image_url);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-ink-surface border border-ink-border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-ink-elevated border border-ink-border overflow-hidden flex items-center justify-center shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={profile?.username || 'Avatar'} className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-7 h-7 text-ink-accent" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold">{profile?.username || user?.username}</h1>
            <p className="text-sm text-ink-muted">{profile?.email || ''}</p>
            <p className="text-xs text-ink-accent mt-1">{stories.length} Published Stories</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/profile/edit">
            <Button variant="secondary" size="sm">
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </Button>
          </Link>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Published Stories</h2>
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-ink-surface animate-pulse" />
            ))}
          </div>
        ) : stories.length === 0 ? (
          <div className="rounded-2xl bg-ink-surface border border-ink-border p-8 text-center space-y-3">
            <p className="text-sm text-ink-muted">You haven&apos;t published any stories yet.</p>
            <Link to="/write/new" className="inline-block">
              <Button size="sm">Write a Story</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {stories.map((story) => (
              <div key={story.id} className="relative group">
                <StoryCard story={story} />
                <button
                  type="button"
                  onClick={() => handleDeleteStory(Number(story.id))}
                  className="absolute top-5 right-5 p-1.5 rounded-lg bg-ink-bg/85 text-red-400 opacity-0 group-hover:opacity-100 transition hover:bg-red-950"
                  title="Delete story"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
