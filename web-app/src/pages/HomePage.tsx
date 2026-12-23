import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Flame, BookMarked, RefreshCw } from 'lucide-react';
import { storyService } from '../services/storyService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../hooks/useAuth';
import type { HomepageData, StorySummary } from '../types';
import { StoryCard } from '../components/StoryCard';
import { StoryCardSkeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';

interface ShelfProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  stories: StorySummary[];
  loading: boolean;
  emptyMessage: string;
}

const StoryShelf: React.FC<ShelfProps> = ({ title, subtitle, icon, stories, loading, emptyMessage }) => (
  <section className="space-y-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-ink-surface border border-ink-border text-ink-accent">{icon}</div>
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-ink-muted">{subtitle}</p>
        </div>
      </div>
      <Link to="/search" className="text-xs text-ink-accent hover:underline">
        Browse all
      </Link>
    </div>

    {loading ? (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[1, 2, 3].map((n) => (
          <StoryCardSkeleton key={n} />
        ))}
      </div>
    ) : stories.length === 0 ? (
      <div className="rounded-2xl bg-ink-surface border border-ink-border/70 p-6 text-sm text-ink-muted">
        {emptyMessage}
      </div>
    ) : (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {stories.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}
      </div>
    )}
  </section>
);

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<HomepageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomepage = useCallback(async () => {
    if (!user?.user_id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await storyService.getHomepage(user.user_id);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load homepage stories.'));
    } finally {
      setLoading(false);
    }
  }, [user?.user_id]);

  useEffect(() => {
    loadHomepage();
  }, [loadHomepage]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl bg-gradient-to-r from-ink-surface to-ink-elevated border border-ink-border p-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.username}</h1>
          <p className="text-sm text-ink-muted mt-1">
            Discover top picks, resume active reads, and explore AI-matched recommendations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadHomepage} loading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
          <Link to="/subscription">
            <Button size="sm">
              <Sparkles className="w-3.5 h-3.5" />
              Try Premium
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 flex items-center justify-between text-sm text-red-300">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={loadHomepage}>
            Retry
          </Button>
        </div>
      )}

      <StoryShelf
        title="Top Picks"
        subtitle="Most liked stories across InkVerse"
        icon={<Flame className="w-4 h-4" />}
        stories={data?.top_picks || []}
        loading={loading}
        emptyMessage="No top picks available right now."
      />

      <StoryShelf
        title="Continue Reading"
        subtitle="Stories currently in your active reading list"
        icon={<BookMarked className="w-4 h-4" />}
        stories={data?.continue_reading || []}
        loading={loading}
        emptyMessage="You have no stories in your Current reading list yet. Open any story and add it to Current!"
      />

      <StoryShelf
        title="Recommended for You"
        subtitle="Personalized via InkVerse recommendation engine"
        icon={<Sparkles className="w-4 h-4" />}
        stories={data?.recommended || []}
        loading={loading}
        emptyMessage="No recommendations returned yet."
      />
    </div>
  );
};
