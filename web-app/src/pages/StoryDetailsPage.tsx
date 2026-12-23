import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Eye, Heart, BookmarkPlus } from 'lucide-react';
import type { ChapterItem, LibraryStatus, StoryDetails } from '../types';
import { storyService } from '../services/storyService';
import { libraryService } from '../services/libraryService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatCount } from '../utilities/media';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';

export const StoryDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const storyId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [story, setStory] = useState<StoryDetails | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [savingLib, setSavingLib] = useState(false);

  useEffect(() => {
    if (!storyId) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([storyService.getStoryDetails(storyId), storyService.getChapters(storyId)])
      .then(([details, chaps]) => {
        if (!active) return;
        setStory(details);
        setChapters(chaps);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Story not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storyId]);

  const handleSaveToLibrary = async (status: LibraryStatus) => {
    if (!user?.user_id || !storyId) return;
    setSavingLib(true);
    try {
      const msg = await libraryService.saveToLibrary(user.user_id, storyId, status);
      showToast(msg, 'success');
      setDialogOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update library'), 'error');
    } finally {
      setSavingLib(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-40 rounded bg-ink-surface" />
        <div className="h-56 rounded-2xl bg-ink-surface" />
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="rounded-2xl bg-ink-surface border border-ink-border p-8 text-center space-y-4">
        <p className="text-red-300">{error || 'Story not found'}</p>
        <Button variant="secondary" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink-text transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="rounded-2xl bg-ink-surface border border-ink-border p-6 sm:p-8 flex flex-col md:flex-row gap-6">
        <div className="w-36 h-52 rounded-2xl bg-ink-elevated border border-ink-border flex items-center justify-center shrink-0 mx-auto md:mx-0">
          <BookOpen className="w-10 h-10 text-ink-accent" />
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{story.title}</h1>
            <p className="text-sm text-ink-accent mt-1">by {story.author || 'InkVerse Author'}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-ink-accent" />
              {formatCount(story.reads)} Reads
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-pink-400" />
              {formatCount(story.likes)} Likes
            </span>
            <span>{chapters.length} Chapters</span>
          </div>

          <p className="text-sm text-ink-text/90 leading-relaxed whitespace-pre-line">
            {story.subtitle || story.description || story.content || 'Start reading to explore this story.'}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to={`/read/${story.id}`}>
              <Button size="lg">Read Now</Button>
            </Link>
            <Button variant="secondary" size="lg" onClick={() => setDialogOpen(true)}>
              <BookmarkPlus className="w-4 h-4" />
              Add to Library
            </Button>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Chapters ({chapters.length})</h2>
        {chapters.length === 0 ? (
          <div className="rounded-2xl bg-ink-surface border border-ink-border p-6 text-sm text-ink-muted">
            No separate chapters published yet. Click Read Now to view the story text.
          </div>
        ) : (
          <div className="divide-y divide-ink-border rounded-2xl bg-ink-surface border border-ink-border overflow-hidden">
            {chapters.map((ch) => (
              <Link
                key={ch.id}
                to={`/read/${story.id}?chapterId=${ch.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-ink-elevated/70 transition"
              >
                <span className="text-sm font-medium">
                  Chapter {ch.chapter_number}: {ch.title}
                </span>
                <span className="text-xs text-ink-accent">Read &rarr;</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Save to Library">
        <p className="text-sm text-ink-muted mb-4">Choose a shelf for &ldquo;{story.title}&rdquo;:</p>
        <div className="space-y-2.5">
          {(['current', 'saved', 'completed'] as LibraryStatus[]).map((status) => (
            <Button
              key={status}
              variant="secondary"
              className="w-full justify-start capitalize"
              loading={savingLib}
              onClick={() => handleSaveToLibrary(status)}
            >
              {status === 'current' ? 'Currently Reading' : status === 'saved' ? 'Saved for Later' : 'Completed'}
            </Button>
          ))}
        </div>
      </Dialog>
    </div>
  );
};
