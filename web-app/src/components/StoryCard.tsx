import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import type { StorySummary } from '../types';
import { resolveMediaUrl } from '../utilities/media';

interface StoryCardProps {
  story: StorySummary;
  badge?: string;
}

export const StoryCard: React.FC<StoryCardProps> = ({ story, badge }) => {
  const storyId = story.story_id || story.id;
  const src = resolveMediaUrl(story.cover_image_url || story.cover_image);
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      to={`/story/${storyId}`}
      className="group block rounded-2xl bg-ink-surface border border-ink-border/70 p-3 hover:border-ink-accent/60 hover:-translate-y-0.5 transition-all duration-150"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-ink-elevated mb-3">
        {src && !imgError ? (
          <img
            src={src}
            alt={story.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted p-4 text-center">
            <BookOpen className="w-8 h-8 text-ink-accent/70" />
            <span className="text-xs line-clamp-2 font-medium text-ink-text/80">{story.title}</span>
          </div>
        )}
        {(badge || story.genre) && (
          <span className="absolute top-2 left-2 rounded-full bg-ink-bg/85 backdrop-blur-sm border border-ink-border px-2.5 py-0.5 text-[11px] font-medium text-ink-accent">
            {badge || story.genre}
          </span>
        )}
      </div>
      <h3 className="font-semibold text-sm text-ink-text line-clamp-1 group-hover:text-ink-accent transition-colors">
        {story.title}
      </h3>
      <p className="text-xs text-ink-muted line-clamp-1 mt-0.5">
        {story.author || story.subtitle || 'InkVerse Author'}
      </p>
    </Link>
  );
};
