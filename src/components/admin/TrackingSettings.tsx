import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, CheckCircle, XCircle, Download, Plus } from 'lucide-react';
import { apiJson } from '@/lib/admin-api';

const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring';
const labelCls = 'block text-xs font-medium text-muted-foreground mb-1';

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return <div role="status" className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm mb-4 ${m.ok ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>{m.ok ? <CheckCircle size={15} /> : <XCircle size={15} />}{m.text}</div>;
}

function readImage(file: File | undefined, cb: (dataUrl: string) => void, err: (m: string) => void) {
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { err('Use a PNG, JPG or WebP image.'); return; }
  if (file.size > 400 * 1024) { err('Image is too large (max 400 KB).'); return; }
  const r = new FileReader();
  r.onload = () => cb(String(r.result));
  r.readAsDataURL(file);
}

export function TrackingSettingsTab() {
  const [f, setF] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    apiJson<{ settings: Record<string, string> }>('/api/admin/settings').then((d) => setF(d.settings)).catch(() => setMsg({ ok: false, text: 'Could not load settings.' })).finally(() => setLoaded(true));
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null);
    try {
      await apiJson('/api/admin/settings', { method: 'PUT', json: { settings: f } });
      setMsg({ ok: true, text: 'Settings saved.' });
    } catch (er) { setMsg({ ok: false, text: (er as Error).message }); } finally { setSaving(false); }
  }

  if (!loaded) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-muted-foreground" /></div>;
  const text = (k: string, label: string, type = 'text', ph?: string) => (
    <div><label className={labelCls}>{label}</label><input type={type} className={inputCls} value={f[k] ?? ''} placeholder={ph} onChange={(e) => set(k, e.target.value)} /></div>
  );

  return (
    <form onSubmit={save} className="flex flex-col gap-8">
      <Msg m={msg} />

      <section>
        <h3 className="text-sm font-semibold mb-3 pb-2 border-b border-border">Tracking</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {text('tracking_prefix', 'Reference prefix', 'text', 'TVR')}
          {text('tracking_format', 'Reference format', 'text', '{PREFIX}-{YEAR}-{SEQ6}')}
          <div><label className={labelCls}>Default timeline order (public page)</label>
            <select className={inputCls} value={f.default_timeline_order ?? 'newest_first'} onChange={(e) => set('default_timeline_order', e.target.value)}>
              <option value="newest_first">Newest first</option><option value="oldest_first">Oldest first</option>
            </select></div>
          <div><label className={labelCls}>Public tracking</label>
            <select className={inputCls} value={f.public_tracking_enabled ?? 'true'} onChange={(e) => set('public_tracking_enabled', e.target.value)}>
              <option value="true">Enabled</option><option value="false">Disabled for everyone</option>
            </select></div>
          <div className="sm:col-span-2"><label className={labelCls}>Transparency notice shown on tracking pages</label>
            <textarea rows={3} className={inputCls} value={f.transparency_notice ?? ''} onChange={(e) => set('transparency_notice', e.target.value)} /></div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">Existing references are never changed. A reference number is never reused, even after deletion.</p>
      </section>

      <section>
        <h3 className="text-sm font-semibold mb-3 pb-2 border-b border-border">Branding</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {text('primary_color', 'Primary color (hex)', 'text', '#0a2342')}
          {text('secondary_color', 'Secondary color (hex)', 'text', '#1d6fb8')}
          {text('font_family', 'Font family')}
          {text('business_address', 'Business address')}
          <div><label className={labelCls}>Logo (PNG/JPG/WebP, max 400 KB)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => readImage(e.target.files?.[0], (d) => set('logo_url', d), (t) => setMsg({ ok: false, text: t }))} className="text-sm" />
            {f.logo_url && <div className="mt-2 flex items-center gap-3"><img src={f.logo_url} alt="Logo preview" className="h-10 w-auto border border-border rounded p-1 bg-white" /><button type="button" onClick={() => set('logo_url', '')} className="text-xs text-destructive">Remove</button></div>}</div>
          <div><label className={labelCls}>Favicon (PNG/JPG/WebP, max 400 KB)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => readImage(e.target.files?.[0], (d) => set('favicon_url', d), (t) => setMsg({ ok: false, text: t }))} className="text-sm" />
            {f.favicon_url && <button type="button" onClick={() => set('favicon_url', '')} className="block text-xs text-destructive mt-2">Remove favicon</button>}</div>
          {text('social_facebook', 'Facebook URL', 'url')}{text('social_x', 'X (Twitter) URL', 'url')}
          {text('social_linkedin', 'LinkedIn URL', 'url')}{text('social_instagram', 'Instagram URL', 'url')}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold mb-3 pb-2 border-b border-border">Email & backup</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {text('email_from_name', 'Email sender name')}
          {text('email_reply_to', 'Reply-to address', 'email')}
          <div><label className={labelCls}>Customer notification emails</label>
            <select className={inputCls} value={f.email_enabled ?? 'true'} onChange={(e) => set('email_enabled', e.target.value)}><option value="true">Enabled</option><option value="false">Paused</option></select></div>
          <div><label className={labelCls}>Backup reminder frequency</label>
            <select className={inputCls} value={f.backup_frequency ?? ''} onChange={(e) => set('backup_frequency', e.target.value)}>
              <option value="">Not set</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
          <div className="sm:col-span-2"><label className={labelCls}>Backup notes (where backups are kept, who is responsible)</label>
            <textarea rows={2} className={inputCls} value={f.backup_notes ?? ''} onChange={(e) => set('backup_notes', e.target.value)} /></div>
        </div>
        <a href="/api/admin/backup" className="inline-flex items-center gap-2 mt-3 px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Download size={14} />Download data backup (JSON)</a>
        <p className="text-xs text-muted-foreground mt-1">Contains customer data: store securely. Login credentials are never included. Also schedule database-level backups with your host.</p>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg disabled:opacity-60">{saving && <Loader2 size={13} className="animate-spin" />}Save settings</button>
      </div>
    </form>
  );
}

export function StatusesTab() {
  const [rows, setRows] = useState<{ id: number; key: string; label: string; kind: string; description: string | null }[]>([]);
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState('active');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const load = () => apiJson<{ statuses: typeof rows }>('/api/admin/statuses').then((d) => setRows(d.statuses)).catch(() => undefined);
  useEffect(() => { void load(); }, []);

  async function add(e: FormEvent) {
    e.preventDefault(); setMsg(null);
    try { await apiJson('/api/admin/statuses', { method: 'POST', json: { label, kind, description } }); setLabel(''); setDescription(''); setMsg({ ok: true, text: 'Custom status added.' }); await load(); }
    catch (er) { setMsg({ ok: false, text: (er as Error).message }); }
  }
  return (
    <div>
      <h3 className="text-sm font-semibold mb-1">Custom shipment statuses</h3>
      <p className="text-xs text-muted-foreground mb-4">The built-in statuses (36 from the specification) are always available. Add extra labels here; they appear in every status selector.</p>
      <Msg m={msg} />
      <form onSubmit={add} className="grid sm:grid-cols-4 gap-3 items-end mb-6">
        <div className="sm:col-span-2"><label className={labelCls}>Label</label><input required maxLength={120} className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} /></div>
        <div><label className={labelCls}>Type</label>
          <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}><option value="active">In progress</option><option value="completed">Milestone reached</option><option value="exception">Needs attention</option><option value="terminal">Final</option></select></div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-secondary text-secondary-foreground text-sm rounded-lg"><Plus size={14} />Add</button>
        <div className="sm:col-span-4"><label className={labelCls}>Public description (optional)</label><input className={inputCls} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      </form>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No custom statuses yet.</p> : (
        <ul className="divide-y divide-border border border-border rounded-lg">
          {rows.map((r) => <li key={r.id} className="px-4 py-2 text-sm flex justify-between"><span>{r.label}</span><span className="text-xs text-muted-foreground font-mono">{r.key}</span></li>)}
        </ul>
      )}
    </div>
  );
}
