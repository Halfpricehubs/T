import { useCallback, useEffect, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { apiJson, useAdminMe } from '@/lib/admin-api';
import { Inbox, Mail, MailOpen, Archive, RefreshCw, User, Clock } from 'lucide-react';

interface SupportMessage {
  id: number; name: string; email: string; subject: string; message: string;
  status: 'unread' | 'read' | 'archived'; createdAt: string | null;
}

function MessagesContent() {
  const { can } = useAdminMe();
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [selected, setSelected] = useState<SupportMessage | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await apiJson<{ messages: SupportMessage[] }>('/api/admin/messages');
      setMessages(data.messages);
      setSelected((current) => current ? data.messages.find((m) => m.id === current.id) ?? null : null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function updateStatus(message: SupportMessage, status: SupportMessage['status']) {
    try {
      await apiJson(`/api/admin/messages/${message.id}`, { method: 'PATCH', json: { status } });
      await load();
    } catch (e) { setError((e as Error).message); }
  }

  const visible = messages.filter((m) => filter === 'all' ? m.status !== 'archived' : filter === 'unread' ? m.status === 'unread' : m.status === 'archived');
  const unread = messages.filter((m) => m.status === 'unread').length;

  if (!can('notifications.read')) return <p className="text-sm text-muted-foreground">You do not have permission to view support messages.</p>;

  return (
    <>
      <Helmet><title>Messages — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <div className="flex items-center justify-between gap-3 mb-5">
        <div><h2 className="text-xl font-bold text-foreground">Customer messages</h2><p className="text-sm text-muted-foreground">{unread} unread messages</p></div>
        <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/>Refresh</button>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="flex gap-2 mb-4">
        {(['all', 'unread', 'archived'] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`px-3 py-2 text-xs rounded-lg border ${filter === value ? 'bg-secondary text-secondary-foreground border-secondary' : 'border-border text-muted-foreground hover:bg-muted'}`}>{value === 'all' ? 'Inbox' : value === 'unread' ? 'Unread' : 'Archived'}</button>)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.4fr)] gap-4">
        <section className="bg-card border border-border rounded-xl overflow-hidden">
          {loading ? <p className="p-5 text-sm text-muted-foreground">Loading messages…</p> : visible.length === 0 ? <div className="p-8 text-center text-sm text-muted-foreground"><Inbox size={24} className="mx-auto mb-2 opacity-50"/>No messages here.</div> : visible.map((m) => <button key={m.id} onClick={() => { setSelected(m); if (m.status === 'unread') void updateStatus(m, 'read'); }} className={`w-full text-left p-4 border-b border-border last:border-0 hover:bg-muted/50 ${selected?.id === m.id ? 'bg-muted' : ''}`}><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold truncate">{m.name}</span>{m.status === 'unread' && <span className="w-2 h-2 rounded-full bg-secondary shrink-0"/>}</div><p className="text-xs font-medium text-foreground truncate mt-1">{m.subject}</p><p className="text-xs text-muted-foreground truncate mt-1">{m.message}</p><p className="text-[11px] text-muted-foreground mt-2">{m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}</p></button>)}
        </section>
        <section className="bg-card border border-border rounded-xl p-5 min-h-64">
          {selected ? <><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-foreground">{selected.subject}</h3><p className="text-sm text-muted-foreground mt-1 flex items-center gap-2"><User size={13}/>{selected.name} · <a className="text-secondary hover:underline" href={`mailto:${selected.email}`}>{selected.email}</a></p><p className="text-xs text-muted-foreground mt-1 flex items-center gap-2"><Clock size={12}/>{selected.createdAt ? new Date(selected.createdAt).toLocaleString() : ''}</p></div><div className="flex gap-2"><button title="Mark unread" onClick={() => void updateStatus(selected, 'unread')} className="p-2 border border-border rounded-lg hover:bg-muted"><Mail size={14}/></button><button title="Archive" onClick={() => void updateStatus(selected, 'archived')} className="p-2 border border-border rounded-lg hover:bg-muted"><Archive size={14}/></button></div></div><div className="border-t border-border mt-5 pt-5 text-sm text-foreground whitespace-pre-wrap break-words">{selected.message}</div><a href={`mailto:${selected.email}?subject=${encodeURIComponent('Re: ' + selected.subject)}`} className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-semibold"><MailOpen size={14}/>Reply by email</a></> : <div className="h-full min-h-56 flex flex-col items-center justify-center text-center text-sm text-muted-foreground"><Inbox size={28} className="mb-2 opacity-50"/>Select a customer message to read it.</div>}
        </section>
      </div>
    </>
  );
}

export default function AdminMessagesPage() {
  return <ProtectedRoute><AdminLayout title="Messages" breadcrumb={[{ label: 'Messages' }]}><MessagesContent /></AdminLayout></ProtectedRoute>;
}
