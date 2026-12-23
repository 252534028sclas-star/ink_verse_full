import React, { useEffect, useState } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { GENRE_OPTIONS, type StorySummary } from '../types';
import { storyService } from '../services/storyService';
import { getApiErrorMessage } from '../services/apiClient';
import { useDebounce } from '../hooks/useDebounce';
import { StoryCard } from '../components/StoryCard';
import { StoryCardSkeleton } from '../components/ui/Skeleton';

export const SearchPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [books, setBooks] = useState<StorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    storyService
      .searchBooks(debouncedQuery.trim(), genre)
      .then((res) => {
        if (active) setBooks(res);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Search failed.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQuery, genre]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Explore Stories</h1>
        <p className="text-sm text-ink-muted mt-1">Search by title or author and filter by genre</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by story title or author..."
            className="w-full rounded-xl bg-ink-surface border border-ink-border pl-10 pr-10 py-2.5 text-sm text-ink-text placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink-accent/50 focus:border-ink-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-text"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          aria-label="Filter by genre"
          className="rounded-xl bg-ink-surface border border-ink-border px-4 py-2.5 text-sm text-ink-text focus:outline-none focus:ring-2 focus:ring-ink-accent/50"
        >
          <option value="All">All Genres</option>
          {GENRE_OPTIONS.map((g) => (
            <option key={g.id} value={g.name}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <StoryCardSkeleton key={n} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl bg-ink-surface border border-ink-border p-10 text-center space-y-2">
          <p className="font-medium text-ink-text">No stories matched your filter</p>
          <p className="text-xs text-ink-muted">Try a different keyword or switch back to All Genres.</p>
        </div>
      ) : (
        <>
          <p className="text-xs text-ink-muted">Showing {books.length} stories</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {books.map((book) => (
              <StoryCard key={book.id} story={book} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
