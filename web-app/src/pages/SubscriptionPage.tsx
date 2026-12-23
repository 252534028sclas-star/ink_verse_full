import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Feather } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';

export const SubscriptionPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink-text"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="rounded-2xl bg-ink-surface border border-ink-border p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-ink-accent/15 border border-ink-accent/35 flex items-center justify-center text-ink-accent mx-auto">
          <Feather className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold">InkVerse Premium</h1>
          <span className="inline-block rounded-full bg-ink-accent/15 px-3 py-0.5 text-xs font-semibold text-ink-accent">
            PREMIUM
          </span>
          <p className="text-sm text-ink-muted">
            Unlock unlimited stories with premium features designed for your enjoyment.
          </p>
        </div>

        <div className="rounded-xl bg-ink-elevated border border-ink-border p-4 text-left space-y-2">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Exclusive Features</span>
            <Check className="w-4 h-4 text-ink-accent" />
          </div>
          <p className="text-xs text-ink-muted">Offline reading, premium recommendations</p>
        </div>

        <div className="rounded-xl bg-ink-elevated border border-ink-border p-5">
          <p className="text-3xl font-bold">
            &#8377; 100 <span className="text-sm font-normal text-ink-muted">/ Month</span>
          </p>
          <p className="text-xs text-ink-muted mt-1">Cancel anytime</p>
        </div>

        <Button
          size="lg"
          className="w-full"
          onClick={() => showToast('InkVerse Premium plan preview selected.', 'info')}
        >
          Start Premium &gt;
        </Button>
      </div>
    </div>
  );
};
