import React from 'react';

export const StoryCardSkeleton: React.FC = () => (
  <div className="rounded-2xl bg-ink-surface border border-ink-border/60 p-3 animate-pulse">
    <div className="aspect-[2/3] w-full rounded-xl bg-ink-elevated mb-3" />
    <div className="h-4 bg-ink-elevated rounded w-4/5 mb-2" />
    <div className="h-3 bg-ink-elevated rounded w-1/2" />
  </div>
);

export const ListRowSkeleton: React.FC = () => (
  <div className="rounded-2xl bg-ink-surface border border-ink-border/60 p-4 flex gap-4 animate-pulse">
    <div className="w-16 h-24 rounded-xl bg-ink-elevated shrink-0" />
    <div className="flex-1 space-y-2 py-1">
      <div className="h-4 bg-ink-elevated rounded w-2/3" />
      <div className="h-3 bg-ink-elevated rounded w-1/3" />
      <div className="h-3 bg-ink-elevated rounded w-5/6" />
    </div>
  </div>
);
