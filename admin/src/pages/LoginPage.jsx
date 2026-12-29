import { useState } from 'react';
import { Shield, Lock, LogOut } from 'lucide-react';
import { useAuth } from '../services/auth.jsx';

export function LoginPage() {
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAuthorized = user && ['admin', 'moderator'].includes(user.role);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      if (!['admin', 'moderator'].includes(loggedInUser?.role)) {
        setError('This account does not have administrator privileges.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (user && !isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="admin-card max-w-md w-full p-6 text-center space-y-4">
          <div className="w-10 h-10 rounded-full bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Administrator Access Required</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Signed in as <span className="font-medium">{user.email}</span> ({user.role}). Only
              administrators or moderators can access this console.
            </p>
          </div>
          <button type="button" onClick={logout} className="admin-btn admin-btn-primary mx-auto">
            <LogOut className="w-3.5 h-3.5" /> Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="admin-card max-w-sm w-full p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--text-primary)] text-[var(--bg-canvas)] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold">OpenShelf Admin Sign In</h1>
            <p className="text-xs text-[var(--text-muted)]">Protected Directory Console</p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-lg bg-[var(--danger-bg)] text-[var(--danger-text)] text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@openshelf.app"
              className="admin-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="admin-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="admin-btn admin-btn-primary w-full">
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
