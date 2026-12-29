import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  AppWindow,
  ExternalLink,
  LogOut,
  Shield,
} from 'lucide-react';

const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5173').replace(
  /\/+$/,
  ''
);

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/ai-assistant', label: 'AI Application Assistant', icon: Sparkles },
  { to: '/applications', label: 'Manage Applications', icon: AppWindow },
];

export function AdminLayout({ user, onLogout, children }) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--text-primary)] text-[var(--bg-canvas)] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">OpenShelf Admin</p>
            <p className="text-[11px] text-[var(--text-muted)]">Isolated Console</p>
          </div>
        </div>

        <nav className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto p-3 border-t border-[var(--border-hairline)] hidden lg:block space-y-2">
          <div className="px-2 py-1">
            <p className="text-xs font-medium truncate">{user?.name}</p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">{user?.email}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <a
              href={PUBLIC_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-btn admin-btn-secondary w-full justify-start"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Public Site
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="admin-btn admin-btn-secondary w-full justify-start text-[var(--danger-text)]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between text-xs">
          <a
            href={PUBLIC_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-secondary)]"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Public Site
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 text-[var(--danger-text)]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
