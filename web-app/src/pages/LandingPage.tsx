import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Feather, ArrowRight, BookOpen, Sparkles, PenTool } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="min-h-screen bg-ink-bg text-ink-text flex flex-col justify-between px-4 py-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-ink-accent/15 border border-ink-accent/35 flex items-center justify-center text-ink-accent">
            <Feather className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">InkVerse</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-ink-muted hover:text-ink-text transition">
            Log in
          </Link>
          <Link to="/signup">
            <Button size="sm">Sign up</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto text-center py-16 space-y-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-ink-surface border border-ink-border px-4 py-1.5 text-xs text-ink-accent font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          Synced with your InkVerse Android &amp; MySQL account
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
          Read, write, and publish stories across every device.
        </h1>
        <p className="text-base sm:text-lg text-ink-muted max-w-xl mx-auto">
          Pick up your chapters where you left off, curate your personal library, and publish original
          fiction directly to the shared InkVerse catalog.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link to="/login">
            <Button size="lg">
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/signup">
            <Button variant="secondary" size="lg">
              Create Account
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 text-left">
          <div className="rounded-2xl bg-ink-surface border border-ink-border p-5 space-y-2">
            <BookOpen className="w-5 h-5 text-ink-accent" />
            <h3 className="font-semibold text-sm">Chapter Reader</h3>
            <p className="text-xs text-ink-muted">Clean distraction-free typography with seamless chapter navigation.</p>
          </div>
          <div className="rounded-2xl bg-ink-surface border border-ink-border p-5 space-y-2">
            <PenTool className="w-5 h-5 text-ink-accent" />
            <h3 className="font-semibold text-sm">Drafts &amp; Publishing</h3>
            <p className="text-xs text-ink-muted">Write drafts, upload covers, add chapters, and publish live.</p>
          </div>
          <div className="rounded-2xl bg-ink-surface border border-ink-border p-5 space-y-2">
            <Sparkles className="w-5 h-5 text-ink-accent" />
            <h3 className="font-semibold text-sm">Smart Picks</h3>
            <p className="text-xs text-ink-muted">Personalized story recommendations powered by the backend engine.</p>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-ink-muted">
        InkVerse Web Application &middot; Connected to XAMPP PHP + MySQL
      </footer>
    </div>
  );
};
