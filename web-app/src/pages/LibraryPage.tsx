import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, BookOpen } from 'lucide-react';
import type { LibraryStatus, StorySummary } from '../types';
import { libraryService } from '../services/libraryService';
import { getApiErrorMessage } from '../services/apiClient';
import { resolveMediaUrl } from '../utilities/media';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ListRowSkeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

const TABS: { key: LibraryStatus; label: string }[] = [
  { key: 'current', label: 'Current' },
  { key: 'saved', label: 'Saved' },
  { key: 'completed', label: 'Completed' },
];

export const LibraryPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<LibraryStatus>('current');
  const [items, setItems] = useState<StorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    if (!user?.user_id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await libraryService.getLibrary(user.user_id, activeTab);
      setItems(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load library.'));
    } finally {
      setLoading(false);
    }
  }, [user?.user_id, activeTab]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleRemove = async (libraryId?: number) => {
    if (!libraryId) return;
    try {
      await libraryService.removeFromLibrary(libraryId);
      setItems((prev) => prev.filter((item) => item.library_id !== libraryId));
      showToast('Removed from library', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove item'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Library</h1>
        <p className="text-sm text-ink-muted mt-1">Manage your current, saved, and completed reads</p>
      </div>

      <div className="inline-flex rounded-xl bg-ink-surface border border-ink-border p-1 gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === t.key
                ? 'bg-ink-accent text-ink-bg font-semibold'
                : 'text-ink-muted hover:text-ink-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <ListRowSkeleton key={n} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-ink-surface border border-ink-border p-10 text-center space-y-3">
          <p className="font-medium">No stories in your {activeTab} list yet</p>
          <p className="text-xs text-ink-muted">Explore stories and add them to your library.</p>
          <Link to="/search" className="inline-block">
            <Button size="sm">Browse Stories</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const storyId = item.story_id || item.id;
            const src = resolveMediaUrl(item.cover_image_url || item.cover_image);
            return (
              <div
                key={item.library_id || storyId}
                className="rounded-2xl bg-ink-surface border border-ink-border p-4 flex items-center gap-4"
              >
                <Link
                  to={`/story/${storyId}`}
                  className="w-16 h-24 rounded-xl bg-ink-elevated overflow-hidden shrink-0 flex items-center justify-center"
                >
                  {src ? (
                    <img src={src} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-6 h-6 text-ink-accent" />
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/story/${storyId}`} className="font-semibold text-sm hover:text-ink-accent line-clamp-1">
                    {item.title}
                  </Link>
                  <p className="text-xs text-ink-muted line-clamp-1 mt-1">
                    {item.subtitle || item.author || 'InkVerse Story'}
                  </p>
                  <span className="inline-block mt-2 rounded-full bg-ink-elevated px-2.5 py-0.5 text-[11px] text-ink-accent capitalize">
                    {activeTab}
                  </span>
                </div>
                {item.library_id && (
                  <button
                    type="button"
                    onClick={() => handleRemove(item.library_id)}
                    className="p-2 rounded-lg text-ink-muted hover:text-red-400 hover:bg-ink-elevated transition"
                    title="Remove from library"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
