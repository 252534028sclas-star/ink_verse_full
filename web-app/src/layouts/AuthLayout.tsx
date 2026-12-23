import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Feather } from 'lucide-react';

export const AuthLayout: React.FC = () => (
  <div className="min-h-screen bg-ink-bg text-ink-text flex flex-col justify-center items-center px-4 py-10">
    <Link to="/" className="flex items-center gap-2.5 mb-8">
      <div className="w-10 h-10 rounded-2xl bg-ink-accent/15 border border-ink-accent/35 flex items-center justify-center text-ink-accent">
        <Feather className="w-5 h-5" />
      </div>
      <span className="text-2xl font-bold tracking-tight">InkVerse</span>
    </Link>
    <div className="w-full max-w-md rounded-2xl bg-ink-surface border border-ink-border p-6 sm:p-8 shadow-2xl">
      <Outlet />
    </div>
  </div>
);
