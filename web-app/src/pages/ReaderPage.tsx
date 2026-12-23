import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { storyService } from '../services/storyService';
import { getApiErrorMessage } from '../services/apiClient';
import type { ChapterItem, StoryDetails } from '../types';
import { Button } from '../components/ui/Button';

export const ReaderPage: React.FC = () => {
  const { storyId: rawStoryId } = useParams<{ storyId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const storyId = Number(rawStoryId);

  const [story, setStory] = useState<StoryDetails | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterBody, setChapterBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storyId) return;
    let active = true;
    setLoading(true);
    setError(null);

    storyService.incrementReads(storyId);

    Promise.all([storyService.getStoryDetails(storyId), storyService.getChapters(storyId)])
      .then(([details, chaps]) => {
        if (!active) return;
        setStory(details);
        setChapters(chaps);

        const paramId = Number(searchParams.get('chapterId'));
        const idx = chaps.findIndex((c) => c.id === paramId);
        if (idx >= 0) setActiveIndex(idx);
        else setActiveIndex(0);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to load reader.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storyId]);

  useEffect(() => {
    if (!story) return;
    if (chapters.length === 0) {
      setChapterTitle(story.title);
      setChapterBody(story.content || 'No chapter content available yet.');
      return;
    }

    const current = chapters[activeIndex] || chapters[0];
    if (!current) return;
    let active = true;
    storyService
      .getChapterContent(current.id)
      .then((res) => {
        if (!active) return;
        setChapterTitle(res.title || current.title);
        setChapterBody(res.content || '');
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load chapter content.'));
      });

    return () => {
      active = false;
    };
  }, [story, chapters, activeIndex]);

  const goToChapter = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= chapters.length) return;
    setActiveIndex(nextIdx);
    setSearchParams({ chapterId: String(chapters[nextIdx].id) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto h-96 rounded-2xl bg-ink-surface animate-pulse" />;
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl bg-ink-surface border border-ink-border p-8 text-center space-y-4">
        <p className="text-red-300">{error}</p>
        <Button variant="secondary" onClick={() => navigate(`/story/${storyId}`)}>
          Back to Story
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-ink-border pb-4">
        <button
          type="button"
          onClick={() => navigate(`/story/${storyId}`)}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink-text"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-xs text-ink-muted truncate">{story?.title}</span>
      </div>

      <article className="rounded-2xl bg-ink-surface border border-ink-border p-6 sm:p-10 space-y-6">
        <header className="space-y-1 border-b border-ink-border/70 pb-4">
          {chapters.length > 0 && (
            <p className="text-xs font-medium uppercase tracking-wider text-ink-accent">
              Chapter {chapters[activeIndex]?.chapter_number} of {chapters.length}
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold">{chapterTitle}</h1>
        </header>

        <div className="font-serif text-base sm:text-lg leading-relaxed text-ink-text/95 whitespace-pre-line">
          {chapterBody.replace(/<[^>]+>/g, '')}
        </div>
      </article>

      {chapters.length > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="secondary"
            disabled={activeIndex === 0}
            onClick={() => goToChapter(activeIndex - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>
          <Button
            variant="primary"
            disabled={activeIndex >= chapters.length - 1}
            onClick={() => goToChapter(activeIndex + 1)}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};
