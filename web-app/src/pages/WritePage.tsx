import React from 'react';
import { Link } from 'react-router-dom';
import { PenTool, FileText, ArrowRight } from 'lucide-react';

export const WritePage: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold">Write Studio</h1>
      <p className="text-sm text-ink-muted mt-1">Create new stories, manage drafts, and add chapters</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <Link
        to="/write/new"
        className="group rounded-2xl bg-ink-surface border border-ink-border p-6 hover:border-ink-accent/60 transition flex flex-col justify-between gap-6"
      >
        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl bg-ink-accent/15 border border-ink-accent/30 flex items-center justify-center text-ink-accent">
            <PenTool className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold group-hover:text-ink-accent transition">Start a New Story</h2>
          <p className="text-sm text-ink-muted">
            Write a title, synopsis, cover image, and opening chapter — save as a draft or publish live.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-accent">
          Create Story <ArrowRight className="w-4 h-4" />
        </span>
      </Link>

      <Link
        to="/write/drafts"
        className="group rounded-2xl bg-ink-surface border border-ink-border p-6 hover:border-ink-accent/60 transition flex flex-col justify-between gap-6"
      >
        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl bg-ink-elevated border border-ink-border flex items-center justify-center text-ink-accent">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold group-hover:text-ink-accent transition">My Drafts</h2>
          <p className="text-sm text-ink-muted">
            Resume editing your saved drafts, attach new chapters, or publish them to the InkVerse catalog.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-accent">
          Open Drafts <ArrowRight className="w-4 h-4" />
        </span>
      </Link>
    </div>
  </div>
);
