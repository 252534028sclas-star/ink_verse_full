import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import { GENRE_OPTIONS } from '../types';
import { writeService } from '../services/writeService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const NewStoryPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editDraftId = Number(searchParams.get('draftId') || 0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [genreId, setGenreId] = useState<number>(1);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!editDraftId) return;
    writeService
      .getDraft(editDraftId)
      .then((draft) => {
        setTitle(draft.title || '');
        setDescription(draft.description || '');
        setContent(draft.content || '');
      })
      .catch((err) => showToast(getApiErrorMessage(err, 'Could not load draft'), 'error'));
  }, [editDraftId, showToast]);

  const handleSave = async (publishNow: boolean) => {
    if (!user?.user_id) return;
    if (!title.trim() || !content.trim()) {
      showToast('Story title and content are required.', 'error');
      return;
    }

    setLoading(true);
    try {
      let storyId = editDraftId;
      if (editDraftId) {
        await writeService.updateDraft({
          id: editDraftId,
          title: title.trim(),
          content: content.trim(),
          genre_ids: [genreId],
        });
      } else {
        const res = await writeService.saveDraft({
          user_id: user.user_id,
          title: title.trim(),
          description: description.trim(),
          content: content.trim(),
          genre_ids: [genreId],
        });
        storyId = res.draft_id;
      }

      if (coverFile && storyId) {
        await writeService.uploadCoverImage(storyId, coverFile);
      }

      if (publishNow && storyId) {
        await writeService.publishStory(storyId);
        showToast('Story published live!', 'success');
        navigate('/profile');
      } else {
        showToast('Draft saved!', 'success');
        navigate('/write/drafts');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save story.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate('/write')}
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink-text"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Write Studio
      </button>

      <div>
        <h1 className="text-2xl font-bold">{editDraftId ? 'Edit Draft' : 'New Story'}</h1>
        <p className="text-sm text-ink-muted mt-1">Write your story details and opening text</p>
      </div>

      <div className="rounded-2xl bg-ink-surface border border-ink-border p-6 space-y-5">
        <Input
          label="Story Title"
          placeholder="Enter a captivating title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
              Primary Genre
            </label>
            <select
              value={genreId}
              onChange={(e) => setGenreId(Number(e.target.value))}
              className="w-full rounded-xl bg-ink-elevated border border-ink-border px-3.5 py-2.5 text-sm text-ink-text"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
              Cover Image (optional)
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-ink-elevated border border-ink-border px-3.5 py-2 text-sm text-ink-muted cursor-pointer hover:border-ink-accent">
              <Upload className="w-4 h-4 text-ink-accent" />
              <span className="truncate">{coverFile ? coverFile.name : 'Choose JPEG/PNG...'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/gif"
                className="hidden"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Short Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A brief hook for readers..."
            className="w-full rounded-xl bg-ink-elevated border border-ink-border px-3.5 py-2.5 text-sm text-ink-text placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink-accent/50"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Story Content
          </label>
          <textarea
            rows={10}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Once upon a time..."
            className="w-full rounded-xl bg-ink-elevated border border-ink-border px-3.5 py-2.5 text-sm text-ink-text placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink-accent/50 font-serif"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button variant="secondary" loading={loading} onClick={() => handleSave(false)}>
            Save as Draft
          </Button>
          <Button loading={loading} onClick={() => handleSave(true)}>
            Publish Story
          </Button>
        </div>
      </div>
    </div>
  );
};
