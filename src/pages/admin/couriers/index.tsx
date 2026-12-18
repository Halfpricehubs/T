import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { CourierMark } from '@/components/CourierMark';
import { apiJson, useAdminMe } from '@/lib/admin-api';
import {
  Plus, Globe, Mail, Phone, Edit, PowerOff, Power, Loader2, ExternalLink, Trash2, RefreshCw,
} from 'lucide-react';

interface Courier {
  id: number;
  name: string;
  code: string;
  website: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  isActive: number;
  isBuiltIn: number;
  shipmentCount: number;
  description: string | null;
  createdAt: string | null;
}

function CourierAvatar({ courier }: { courier: Courier }) {
  return <div className="w-14 flex justify-center shrink-0"><CourierMark name={courier.name} logo={courier.logoUrl} website={courier.website} size="md" /></div>;
}

function CouriersContent() {
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const { can } = useAdminMe();
  const [notice, setNotice] = useState('');

  const fetchCouriers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/couriers');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json() as { couriers: Courier[] };
      setCouriers(data.couriers);
    } catch { setError('Could not load couriers.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCouriers(); }, [fetchCouriers]);

  async function toggleStatus(courier: Courier) {
    setTogglingId(courier.id);
    try {
      const newStatus = courier.isActive === 1 ? 0 : 1;
      const res = await fetch(`/api/admin/couriers/${courier.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: newStatus }),
      });
      if (res.ok) {
        setCouriers((prev) =>
          prev.map((c) => c.id === courier.id ? { ...c, isActive: newStatus } : c)
        );
      }
    } catch { /* silent */ }
    finally { setTogglingId(null); }
  }

  async function remove(c: Courier) {
    if (!window.confirm(`Delete "${c.name}"? This cannot be undone.`)) return;
    try { await apiJson(`/api/admin/couriers/${c.id}`, { method: 'DELETE' }); setCouriers((p) => p.filter((x) => x.id !== c.id)); }
    catch (e) { setError((e as Error).message); }
  }
  async function seed() {
    try { const r = await apiJson<{ added: number }>('/api/admin/couriers/seed', { method: 'POST' }); setNotice(r.added ? `${r.added} default couriers added.` : 'All default couriers are already present.'); await fetchCouriers(); }
    catch (e) { setError((e as Error).message); }
  }

  const filtered = couriers.filter((c) => {
    if (filter === 'active') return c.isActive === 1;
    if (filter === 'inactive') return c.isActive === 0;
    return true;
  });

  const activeCount = couriers.filter((c) => c.isActive === 1).length;
  const inactiveCount = couriers.filter((c) => c.isActive === 0).length;

  return (
    <>
      <Helmet>
        <title>Couriers — TRANSVORA Admin</title>
        <meta name="description" content="Manage courier partners for TRANSVORA." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Couriers — TRANSVORA Admin</h1>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Couriers</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {activeCount} active · {inactiveCount} inactive
          </p>
        </div>
        {can('couriers.manage') && (
          <div className="flex gap-2">
            <button type="button" onClick={() => void seed()} className="flex items-center gap-2 px-3 py-2 border border-border text-sm rounded-lg hover:bg-muted"><RefreshCw size={14} />Restore default couriers</button>
            <Link to="/admin/couriers/new"
              className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
              <Plus size={15} />
              Add Courier
            </Link>
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 mb-4 bg-muted rounded-lg p-1 w-fit">
        {(['all', 'active', 'inactive'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize ${
              filter === f
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}>
            {f === 'all' ? `All (${couriers.length})` : f === 'active' ? `Active (${activeCount})` : `Inactive (${inactiveCount})`}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm text-destructive mb-4">{error}</p>}
      {notice && <p role="status" className="text-sm text-success mb-4">{notice}</p>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-muted" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-32 mb-1" />
                  <div className="h-3 bg-muted rounded w-16" />
                </div>
              </div>
              <div className="h-3 bg-muted rounded w-full mb-2" />
              <div className="h-3 bg-muted rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-xl px-5 py-12 text-center">
          <p className="text-muted-foreground text-sm">
            {filter === 'all' ? 'No couriers yet. Add your first courier.' : `No ${filter} couriers.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((courier) => (
            <div key={courier.id}
              className={`bg-card border rounded-xl p-5 flex flex-col gap-3 transition-opacity ${
                courier.isActive === 0 ? 'border-border opacity-60' : 'border-border'
              }`}>
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <CourierAvatar courier={courier} />
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{courier.name}</p>
                    <p className="text-xs font-mono text-muted-foreground">{courier.code}</p>
                  </div>
                </div>
                <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                  courier.isActive === 1
                    ? 'bg-accent/15 text-accent'
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {courier.isActive === 1 ? 'Active' : 'Inactive'}
                </span>
              </div>

              {/* Contact info */}
              <div className="flex flex-col gap-1.5">
                {courier.website && (
                  <a href={courier.website} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-muted-foreground hover:text-secondary transition-colors truncate">
                    <Globe size={12} className="shrink-0" />
                    <span className="truncate">{courier.website.replace(/^https?:\/\//, '')}</span>
                    <ExternalLink size={10} className="shrink-0" />
                  </a>
                )}
                {courier.contactEmail && (
                  <a href={`mailto:${courier.contactEmail}`}
                    className="flex items-center gap-2 text-xs text-muted-foreground hover:text-secondary transition-colors truncate">
                    <Mail size={12} className="shrink-0" />
                    <span className="truncate">{courier.contactEmail}</span>
                  </a>
                )}
                {courier.contactPhone && (
                  <a href={`tel:${courier.contactPhone}`}
                    className="flex items-center gap-2 text-xs text-muted-foreground hover:text-secondary transition-colors">
                    <Phone size={12} className="shrink-0" />
                    {courier.contactPhone}
                  </a>
                )}
                {!courier.website && !courier.contactEmail && !courier.contactPhone && (
                  <p className="text-xs text-muted-foreground/60 italic">No contact info</p>
                )}
              </div>

              {courier.notes && (
                <p className="text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2 line-clamp-2">
                  {courier.notes}
                </p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1 border-t border-border mt-auto">
                {can('couriers.manage') && <Link to={`/admin/couriers/${courier.id}/edit`}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <Edit size={12} />
                  Edit
                </Link>}
                {can('couriers.manage') && <button onClick={() => toggleStatus(courier)} disabled={togglingId === courier.id}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs border rounded-lg transition-colors disabled:opacity-50 ${
                    courier.isActive === 1
                      ? 'border-destructive/30 text-destructive hover:bg-destructive/10'
                      : 'border-accent/30 text-accent hover:bg-accent/10'
                  }`}>
                  {togglingId === courier.id
                    ? <Loader2 size={12} className="animate-spin" />
                    : courier.isActive === 1
                      ? <PowerOff size={12} />
                      : <Power size={12} />
                  }
                  {courier.isActive === 1 ? 'Deactivate' : 'Reactivate'}
                </button>}
                {can('couriers.manage') && !courier.isBuiltIn && courier.shipmentCount === 0 && (
                  <button onClick={() => void remove(courier)} aria-label={`Delete ${courier.name}`} className="p-1.5 text-destructive rounded-lg hover:bg-destructive/10"><Trash2 size={13} /></button>
                )}
                <Link to={`/admin/shipments?courierId=${courier.id}`}
                  className="ml-auto text-xs text-muted-foreground hover:text-secondary transition-colors">
                  {courier.shipmentCount} shipment{courier.shipmentCount === 1 ? '' : 's'} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function AdminCouriersPage() {
  return (
    <ProtectedRoute>
      <AdminLayout title="Couriers" breadcrumb={[{ label: 'Couriers' }]}>
        <CouriersContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
