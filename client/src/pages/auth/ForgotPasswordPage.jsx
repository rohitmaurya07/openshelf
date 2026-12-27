import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export function ForgotPasswordPage() {
  useDocumentTitle('Reset Password');
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast('Reset instructions sent if account exists', 'success');
    } catch {
      toast('Could not process request', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="surface-card p-8">
        <h1 className="font-editorial text-2xl font-semibold mb-2">Reset your password</h1>
        <p className="text-sm text-secondary mb-6">
          Enter your account email and we will send password reset instructions.
        </p>

        {sent ? (
          <div className="p-4 bg-[var(--bg-subtle)] border border-hairline text-sm">
            If an account exists for <strong>{email}</strong>, check your inbox for a reset link.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] text-sm font-medium"
            >
              Send Reset Link
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs">
          <Link to="/login" className="text-[var(--accent)] underline">Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}
