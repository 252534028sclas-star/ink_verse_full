import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { Home, Search, Library, PenSquare, User, Sparkles, LogOut, Feather } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/write', label: 'Write', icon: PenSquare },
  { to: '/profile', label: 'Profile', icon: User },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-ink-bg text-ink-text flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-ink-surface border-r border-ink-border">
        <div className="p-6 flex items-center gap-3 border-b border-ink-border/70">
          <div className="w-9 h-9 rounded-xl bg-ink-accent/15 border border-ink-accent/30 flex items-center justify-center text-ink-accent">
            <Feather className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">InkVerse</span>
            <p className="text-[11px] text-ink-muted">Shared MySQL Edition</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-ink-accent/15 text-ink-accent border border-ink-accent/30'
                    : 'text-ink-muted hover:text-ink-text hover:bg-ink-elevated/70'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 space-y-3 border-t border-ink-border/70">
          <Link
            to="/subscription"
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-ink-accent/15 border border-ink-accent/40 px-3 py-2.5 text-xs font-semibold text-ink-accent hover:bg-ink-accent/25 transition"
          >
            <Sparkles className="w-4 h-4" />
            Try InkVerse Premium
          </Link>

          <div className="flex items-center justify-between px-2 py-1">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-text truncate">{user?.username}</p>
              <p className="text-[11px] text-ink-muted">ID #{user?.user_id}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-ink-muted hover:text-red-400 hover:bg-ink-elevated transition"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-20 md:pb-0">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-ink-surface/95 backdrop-blur-md border-b border-ink-border px-4 py-3">
          <Link to="/home" className="flex items-center gap-2 font-bold text-base">
            <Feather className="w-5 h-5 text-ink-accent" />
            InkVerse
          </Link>
          <Link
            to="/subscription"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-accent/15 border border-ink-accent/40 px-3 py-1 text-xs font-semibold text-ink-accent"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Premium
          </Link>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ink-surface/95 backdrop-blur-md border-t border-ink-border grid grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 text-[11px] gap-1 ${
                isActive ? 'text-ink-accent font-semibold' : 'text-ink-muted'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
