import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export function RegisterPage() {
  useDocumentTitle('Create Account');
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      toast('Account created', 'success');
      navigate('/');
    } catch (err) {
      toast(err.response?.data?.message || 'Could not register', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="surface-card p-8">
        <span className="font-mono-meta text-xs uppercase tracking-wider text-[var(--accent)]">
          Join the Community
        </span>
        <h1 className="font-editorial text-3xl font-semibold mt-1 mb-6">Create an account</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Username</label>
            <input
              type="text"
              required
              pattern="^[a-zA-Z0-9_-]{3,30}$"
              value={form.username}
              onChange={(e) => setForm((f) => ({ ...f, username: e.target.value.toLowerCase() }))}
              placeholder="letters, numbers, _ or -"
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn w-full py-2.5 bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 pt-4 border-t border-hairline text-xs text-secondary text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--accent)] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
