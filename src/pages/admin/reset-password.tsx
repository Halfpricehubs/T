import { useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { resetPassword } from '@/lib/auth/auth-client.tsx';
import { AlertCircle } from 'lucide-react';

export default function AdminResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 10) { setError('Password must be at least 10 characters.'); return; }
    if (password !== confirm) { setError('The two passwords do not match.'); return; }
    setLoading(true);
    try {
      const res = await resetPassword(password, token);
      if (res.error) setError('This reset link is invalid or has expired. Please request a new one.');
      else navigate('/admin/login');
    } catch {
      setError('Something went wrong. Please request a new reset link.');
    } finally {
      setLoading(false);
    }
  }

  const cls = 'w-full px-3 py-2.5 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring';
  return (
    <>
      <Helmet><title>Choose a New Password — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <div className="min-h-screen bg-primary flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-card rounded-xl border border-border shadow-xl p-8">
          <h1 className="text-xl font-bold text-foreground mb-1">Choose a new password</h1>
          <p className="text-sm text-muted-foreground mb-6">Use at least 10 characters.</p>
          {!token ? (
            <p className="text-sm text-destructive">This reset link is missing its token. Please request a new one.</p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
                </div>
              )}
              <input type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" aria-label="New password" className={cls} />
              <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" aria-label="Confirm new password" className={cls} />
              <button type="submit" disabled={loading} className="w-full py-2.5 bg-secondary text-secondary-foreground font-semibold text-sm rounded-lg hover:opacity-90 disabled:opacity-60">
                {loading ? 'Saving…' : 'Update password'}
              </button>
            </form>
          )}
          <Link to="/admin/login" className="block text-center text-sm text-secondary hover:underline mt-6">Back to sign in</Link>
        </div>
      </div>
    </>
  );
}
