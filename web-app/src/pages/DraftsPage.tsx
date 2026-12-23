import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Send, BookPlus } from 'lucide-react';
import type { DraftItem } from '../types';
import { writeService } from '../services/writeService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatDate } from '../utilities/media';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Input } from '../components/ui/Input';

export const DraftsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chapterStoryId, setChapterStoryId] = useState<number | null>(null);
  const [chapterNum, setChapterNum] = useState('1');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterContent, setChapterContent] = useState('');
  const [savingChapter, setSavingChapter] = useState(false);

  const loadDrafts = useCallback(async () => {
    if (!user?.user_id) return;
    setLoading(true);
    try {
      const list = await writeService.getDrafts(user.user_id);
      setDrafts(list);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load drafts'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.user_id, showToast]);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  const handlePublish = async (id: number) => {
    try {
      await writeService.publishStory(id);
      setDrafts((prev) => prev.filter((d) => d.id !== id));
      showToast('Story published!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to publish'), 'error');
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterStoryId || !chapterContent.trim()) {
      showToast('Chapter content is required.', 'error');
      return;
    }
    setSavingChapter(true);
    try {
      const msg = await writeService.saveChapter({
        story_id: chapterStoryId,
        chapter_number: Number(chapterNum) || 1,
        title: chapterTitle.trim() || `Chapter ${chapterNum}`,
        content: chapterContent.trim(),
      });
      showToast(msg, 'success');
      setChapterStoryId(null);
      setChapterTitle('');
      setChapterContent('');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save chapter'), 'error');
    } finally {
      setSavingChapter(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate('/write')}
            className="inline-flex items-center gap-2 text-xs text-ink-muted hover:text-ink-text"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Write Studio
          </button>
          <h1 className="text-2xl font-bold">My Drafts</h1>
        </div>
        <Link to="/write/new">
          <Button size="sm">
            <Plus className="w-4 h-4" />
            New Draft
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-ink-surface animate-pulse" />
          ))}
        </div>
      ) : drafts.length === 0 ? (
        <div className="rounded-2xl bg-ink-surface border border-ink-border p-10 text-center space-y-3">
          <p className="font-medium">No drafts saved yet</p>
          <Link to="/write/new" className="inline-block">
            <Button size="sm">Create Your First Draft</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {drafts.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl bg-ink-surface border border-ink-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <h3 className="font-semibold text-base truncate">{d.title}</h3>
                <p className="text-xs text-ink-muted line-clamp-1">
                  {d.description || d.content || 'Draft story'}
                </p>
                <p className="text-[11px] text-ink-muted">{formatDate(d.created_at)}</p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link to={`/write/new?draftId=${d.id}`}>
                  <Button size="sm" variant="secondary">
                    Edit
                  </Button>
                </Link>
                <Button size="sm" variant="secondary" onClick={() => setChapterStoryId(d.id)}>
                  <BookPlus className="w-3.5 h-3.5" />
                  Add Chapter
                </Button>
                <Button size="sm" onClick={() => handlePublish(d.id)}>
                  <Send className="w-3.5 h-3.5" />
                  Publish
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={chapterStoryId !== null} onClose={() => setChapterStoryId(null)} title="Add / Update Chapter">
        <form onSubmit={handleSaveChapter} className="space-y-4">
          <Input
            label="Chapter Number"
            type="number"
            min={1}
            value={chapterNum}
            onChange={(e) => setChapterNum(e.target.value)}
          />
          <Input
            label="Chapter Title"
            placeholder="e.g. Into the Mist"
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">Content</label>
            <textarea
              rows={5}
              value={chapterContent}
              onChange={(e) => setChapterContent(e.target.value)}
              className="w-full rounded-xl bg-ink-elevated border border-ink-border px-3 py-2 text-sm text-ink-text"
              placeholder="Write chapter text..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setChapterStoryId(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingChapter}>
              Save Chapter
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
