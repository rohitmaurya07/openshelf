import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export function LoginPage() {
  useDocumentTitle('Sign In');
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login({ email, password });
      toast('Signed in', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      toast(err.response?.data?.message || 'Invalid credentials', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="surface-card p-8">
        <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
          Member Access
        </span>
        <h1 className="font-editorial text-3xl font-semibold mt-1 mb-6">Sign in to OpenShelf</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="ui-input w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs text-secondary hover:text-[var(--accent)]">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn w-full py-2.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] text-sm font-medium disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 pt-4 border-t border-hairline text-xs text-secondary text-center">
          New to OpenShelf?{' '}
          <Link to="/register" className="text-[var(--accent)] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
