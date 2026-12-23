import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { GENRE_OPTIONS } from '../types';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';

export const GenreSelectionPage: React.FC = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const toggleGenre = (name: string) => {
    setSelected((prev) => {
      if (prev.includes(name)) return prev.filter((g) => g !== name);
      if (prev.length >= 4) {
        showToast('You can select up to 4 favorite genres.', 'info');
        return prev;
      }
      return [...prev, name];
    });
  };

  const handleContinue = async () => {
    if (!user?.user_id) return;
    if (!selected.length) {
      showToast('Select at least 1 genre to personalize your feed.', 'error');
      return;
    }
    setLoading(true);
    try {
      await authService.saveUserGenres(user.user_id, selected);
      showToast('Preferences saved!', 'success');
      navigate('/home', { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save genres.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink-bg text-ink-text flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl bg-ink-surface border border-ink-border p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Choose your favorite genres</h1>
          <p className="text-sm text-ink-muted mt-1">
            Select up to 4 genres ({selected.length}/4 selected) to tailor your recommendations.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {GENRE_OPTIONS.map((g) => {
            const active = selected.includes(g.name);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGenre(g.name)}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-sm font-medium transition ${
                  active
                    ? 'bg-ink-accent/15 border-ink-accent text-ink-accent'
                    : 'bg-ink-elevated border-ink-border text-ink-text hover:border-ink-muted'
                }`}
              >
                <span>{g.name}</span>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="flex justify-between items-center pt-2">
          <Button variant="ghost" onClick={() => navigate('/home')}>
            Skip for now
          </Button>
          <Button onClick={handleContinue} loading={loading}>
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};
