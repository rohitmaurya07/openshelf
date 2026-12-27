import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Bookmark,
  Menu,
  X,
  Sun,
  Moon,
  User,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { BRAND } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { SearchOverlay } from './SearchOverlay.jsx';

export function Header() {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2 pointer-events-none">
        <div className="pointer-events-auto max-w-7xl mx-auto rounded-full border border-hairline bg-[var(--bg-surface)] shadow-sm px-4 sm:px-5 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <span className="w-7 h-7 rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] flex items-center justify-center font-editorial font-bold text-sm">
                O
              </span>
              <span className="font-editorial text-lg font-semibold tracking-tight">
                {BRAND.name}
              </span>
            </Link>

            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
              {BRAND.navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-3.5 py-1.5 rounded-full text-sm transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                        : 'text-secondary hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="rounded-full flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline bg-[var(--bg-canvas)] text-secondary hover:text-[var(--text-primary)] transition-colors"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline font-mono-meta text-[11px] px-1.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-muted">
                /
              </kbd>
            </button>

            <Link
              to="/submit"
              className="rounded-full hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Submit App</span>
            </Link>

            <button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="rounded-full p-2 border border-hairline bg-[var(--bg-canvas)] text-secondary hover:text-[var(--text-primary)]"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <div className="hidden md:flex items-center gap-1.5">
                <Link
                  to="/saved"
                  title="Saved Apps"
                  aria-label="Saved Apps"
                  className="rounded-full p-2 border border-hairline bg-[var(--bg-canvas)] text-secondary hover:text-[var(--text-primary)]"
                >
                  <Bookmark className="w-4 h-4" />
                </Link>
                {(user.role === 'admin' || user.role === 'moderator') && (
                  <Link
                    to="/admin"
                    title="Admin Dashboard"
                    aria-label="Admin Dashboard"
                    className="rounded-full p-2 border border-hairline bg-[var(--bg-canvas)] text-[var(--accent)]"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to={`/profile/${user.username}`}
                  className="rounded-full flex items-center gap-1.5 px-3 py-1.5 border border-hairline bg-[var(--bg-canvas)] text-sm hover:bg-[var(--bg-subtle)]"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[90px] truncate">{user.username}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="rounded-full p-2 border border-hairline bg-[var(--bg-canvas)] text-secondary hover:text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-full hidden md:inline-flex items-center px-3.5 py-1.5 text-sm border border-hairline bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]"
              >
                Sign In
              </Link>
            )}

            <button
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="rounded-full lg:hidden p-2 border border-hairline bg-[var(--bg-canvas)]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="pointer-events-auto lg:hidden max-w-7xl mx-auto mt-2 rounded-2xl border border-hairline bg-[var(--bg-surface)] shadow-lg px-4 py-4 space-y-3">
            <nav className="flex flex-col gap-2">
              {BRAND.navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm text-secondary hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="pt-3 border-t border-hairline flex flex-wrap gap-2">
              <Link
                to="/submit"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-1.5 text-sm bg-[var(--accent)] text-white"
              >
                Submit App
              </Link>
              {user ? (
                <>
                  <Link
                    to="/saved"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-1.5 text-sm border border-hairline"
                  >
                    Saved Apps
                  </Link>
                  <Link
                    to={`/profile/${user.username}`}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-1.5 text-sm border border-hairline"
                  >
                    Profile
                  </Link>
                  {(user.role === 'admin' || user.role === 'moderator') && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-1.5 text-sm border border-hairline text-[var(--accent)]"
                    >
                      Admin
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="px-3 py-1.5 text-sm border border-hairline text-red-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-1.5 text-sm border border-hairline"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
