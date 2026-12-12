import { useEffect, useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { AccountSecurityTab } from '@/pages/admin/settings/index';
import { apiJson, useAdminMe } from '@/lib/admin-api';
import { ALL_ROLES, ROLE_LABELS, type AdminRole } from '@/lib/permissions';
import { Loader2, UserPlus } from 'lucide-react';

interface AdminRow { id: string; name: string; email: string; role: AdminRole; accountStatus: string; lastLogin: string | null }
const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring';

function AdminManager() {
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'shipment_manager' as AdminRole });
  const [busy, setBusy] = useState(false);
  const load = () => apiJson<{ admins: AdminRow[] }>('/api/admin/admins').then((d) => setRows(d.admins)).catch((e) => setErr((e as Error).message));
  useEffect(() => { void load(); }, []);

  async function create(e: FormEvent) {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try { await apiJson('/api/admin/admins', { method: 'POST', json: f }); setOk('Administrator created.'); setF({ ...f, name: '', email: '', password: '' }); await load(); }
    catch (er) { setErr((er as Error).message); } finally { setBusy(false); }
  }
  async function patch(id: string, body: Record<string, string>) {
    setErr(''); setOk('');
    try { await apiJson(`/api/admin/admins/${id}`, { method: 'PATCH', json: body }); setOk('Administrator updated.'); await load(); }
    catch (er) { setErr((er as Error).message); }
  }

  return (
    <section className="bg-card border border-border rounded-xl p-6 mt-6">
      <h2 className="text-base font-semibold mb-1">Administrators</h2>
      <p className="text-xs text-muted-foreground mb-4">Only Super Administrators can see this section. Disabling an account signs it out immediately.</p>
      {err && <p role="alert" className="text-sm text-destructive mb-3">{err}</p>}
      {ok && <p role="status" className="text-sm text-success mb-3">{ok}</p>}
      <div className="overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground border-b border-border"><th className="py-2 pr-3">Name</th><th className="pr-3">Email</th><th className="pr-3">Role</th><th className="pr-3">Status</th><th>Last login</th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-b border-border last:border-0">
                <td className="py-2 pr-3">{a.name}</td><td className="pr-3">{a.email}</td>
                <td className="pr-3"><select aria-label={`Role for ${a.name}`} className="px-2 py-1 text-xs border border-input rounded bg-background" value={a.role} onChange={(e) => void patch(a.id, { role: e.target.value })}>{ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></td>
                <td className="pr-3"><button type="button" onClick={() => void patch(a.id, { accountStatus: a.accountStatus === 'active' ? 'disabled' : 'active' })} className={`text-xs px-2 py-1 rounded-full ${a.accountStatus === 'active' ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}`}>{a.accountStatus === 'active' ? 'Active — disable' : 'Disabled — enable'}</button></td>
                <td className="text-xs text-muted-foreground">{a.lastLogin ? new Date(a.lastLogin).toLocaleString() : 'Never'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form onSubmit={create} className="grid sm:grid-cols-2 gap-3 max-w-2xl">
        <h3 className="sm:col-span-2 text-sm font-semibold">Add administrator</h3>
        <input required placeholder="Full name" aria-label="Full name" className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input required type="email" placeholder="Email" aria-label="Email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input required type="password" minLength={10} autoComplete="new-password" placeholder="Temporary password (10+ characters)" aria-label="Temporary password" className={inputCls} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <select aria-label="Role" className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as AdminRole })}>{ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
        <button type="submit" disabled={busy} className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg disabled:opacity-60">{busy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}Create administrator</button>
      </form>
    </section>
  );
}

function Content() {
  const { me, can } = useAdminMe();
  return (
    <>
      <Helmet><title>Account & Security — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <h1 className="sr-only">Account and Security</h1>
      {me && <p className="text-sm text-muted-foreground mb-4">Signed in as <strong className="text-foreground">{me.name}</strong> · {me.roleLabel}</p>}
      <div className="bg-card border border-border rounded-xl p-6"><AccountSecurityTab /></div>
      {can('admins.manage') && <AdminManager />}
    </>
  );
}

export default function AdminAccountPage() {
  return (
    <ProtectedRoute>
      <AdminLayout title="Account & Security" breadcrumb={[{ label: 'Account & Security' }]}><Content /></AdminLayout>
    </ProtectedRoute>
  );
}
