import { useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { requestPasswordReset } from '@/lib/auth/auth-client.tsx';
import { Mail, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email.trim(), `${window.location.origin}/admin/reset-password`);
      // Always show the same message so account existence is never revealed
      setSent(true);
    } catch {
      setError('We could not process that request right now. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Forgot Password — TRANSVORA Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="min-h-screen bg-primary flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-card rounded-xl border border-border shadow-xl p-8">
          <h1 className="text-xl font-bold text-foreground mb-1">Reset your password</h1>
          <p className="text-sm text-muted-foreground mb-6">Enter your administrator email and we&rsquo;ll send you a reset link.</p>
          {sent ? (
            <div className="flex items-start gap-3 bg-success/10 border border-success/20 text-success rounded-lg px-4 py-3 text-sm">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>If an administrator account exists for that address, a reset link has been sent. The link expires in 1 hour.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {error && (
                <div className="flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
                </div>
              )}
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com"
                  aria-label="Email address"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 bg-secondary text-secondary-foreground font-semibold text-sm rounded-lg hover:opacity-90 disabled:opacity-60">
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          )}
          <Link to="/admin/login" className="block text-center text-sm text-secondary hover:underline mt-6">Back to sign in</Link>
        </div>
      </div>
    </>
  );
}
