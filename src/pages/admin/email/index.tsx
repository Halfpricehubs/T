import { useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { apiJson, useAdminMe } from '@/lib/admin-api';
import { Send, Loader2, CheckCircle, AlertCircle, Mail } from 'lucide-react';

function EmailContent() {
  const { can } = useAdminMe();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); setSending(true); setResult(null);
    try {
      await apiJson('/api/admin/email/send', { method: 'POST', json: { to, subject, message } });
      setResult({ ok: true, text: 'Email sent successfully through Resend.' });
      setTo(''); setSubject(''); setMessage('');
    } catch (error) {
      setResult({ ok: false, text: (error as Error).message });
    } finally { setSending(false); }
  }

  const input = 'w-full px-3 py-2.5 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring';
  if (!can('notifications.read')) return <p className="text-sm text-muted-foreground">You do not have permission to send email.</p>;
  return <>
    <Helmet><title>Compose Email — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
    <div className="max-w-3xl">
      <div className="mb-5"><h2 className="text-xl font-bold text-foreground">Send a custom email</h2><p className="text-sm text-muted-foreground mt-1">Send a one-off message to a customer using the connected Resend account.</p></div>
      <form onSubmit={submit} className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4">
        <label className="text-sm font-medium">Recipient email<input className={input + ' mt-1'} type="email" required value={to} onChange={(e) => setTo(e.target.value)} placeholder="customer@example.com"/></label>
        <label className="text-sm font-medium">Subject<input className={input + ' mt-1'} required maxLength={500} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="How can we help?"/></label>
        <label className="text-sm font-medium">Message<textarea className={input + ' mt-1'} required rows={9} maxLength={20000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your email message…"/></label>
        {result && <div role={result.ok ? 'status' : 'alert'} className={`flex gap-2 items-start rounded-lg px-4 py-3 text-sm ${result.ok ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>{result.ok ? <CheckCircle size={16}/> : <AlertCircle size={16}/>}<span>{result.text}</span></div>}
        <div className="flex justify-end"><button type="submit" disabled={sending} className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground rounded-lg text-sm font-semibold disabled:opacity-60">{sending ? <Loader2 size={15} className="animate-spin"/> : <Send size={15}/>}Send with Resend</button></div>
      </form>
    </div>
  </>;
}

export default function AdminEmailPage() {
  return <ProtectedRoute><AdminLayout title="Compose Email" breadcrumb={[{ label: 'Email' }]}><EmailContent /></AdminLayout></ProtectedRoute>;
}
