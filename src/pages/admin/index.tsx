import { useEffect, useState, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { StatusBadge } from '@/components/StatusBadge';
import { apiJson, useAdminMe } from '@/lib/admin-api';
import { Package, Truck, CheckCircle, Clock, AlertTriangle, ArrowRight, TrendingUp, RefreshCw, FileEdit, PackageCheck, XCircle, Inbox, MessageSquare, MailPlus } from 'lucide-react';

interface Row { id: number; transvRef: string; status: string; senderCity: string | null; senderCountry: string | null; recipientCity: string | null; recipientCountry: string | null; courierName: string | null; createdAt: string | null; updatedAt: string | null }
interface Stats {
  total: number; draft: number; registered: number; inTransit: number; outForDelivery: number; delivered: number; delayed: number; exception: number; cancelled: number;
  recentCreated: Row[]; recentUpdated: Row[]; recentDelivered: Row[]; recentExceptions: Row[];
  recentActivity: { id: number; action: string; adminEmail: string | null; entityId: string | null; createdAt: string | null }[];
}

function StatCard({ label, value, icon: Icon, color, loading, href }: { label: string; value: number; icon: React.ElementType; color: string; loading: boolean; href: string }) {
  return (
    <Link to={href} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3 hover:border-secondary/50 transition-colors">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${color}`}><Icon size={18} /></div>
      <div>
        <p className="text-xs text-muted-foreground font-medium">{label}</p>
        {loading ? <div className="h-6 w-10 bg-muted animate-pulse rounded mt-1" /> : <p className="text-xl font-bold text-foreground">{value.toLocaleString()}</p>}
      </div>
    </Link>
  );
}

function RecentList({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="bg-card border border-border rounded-xl p-5">
      <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
        <ul className="flex flex-col gap-1">
          {rows.map((s) => (
            <li key={s.id}>
              <Link to={`/admin/shipments/${s.transvRef}`} className="flex items-center justify-between gap-3 px-2 py-2 rounded-lg hover:bg-muted">
                <span className="min-w-0">
                  <span className="block text-sm font-mono font-semibold">{s.transvRef}</span>
                  <span className="block text-xs text-muted-foreground truncate">{[s.senderCity, s.senderCountry].filter(Boolean).join(', ') || '—'} → {[s.recipientCity, s.recipientCountry].filter(Boolean).join(', ') || '—'}</span>
                </span>
                <StatusBadge status={s.status} size="xs" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DashboardContent() {
  const { can } = useAdminMe();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true); setError('');
    try { setStats(await apiJson<Stats>('/api/admin/dashboard')); }
    catch { setError('Could not load dashboard data. Please refresh.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void fetchStats(); }, [fetchStats]);

  const cards = [
    { label: 'Total shipments', value: stats?.total ?? 0, icon: Package, color: 'bg-secondary/10 text-secondary', href: '/admin/shipments' },
    { label: 'Drafts', value: stats?.draft ?? 0, icon: FileEdit, color: 'bg-muted text-muted-foreground', href: '/admin/shipments?status=draft' },
    { label: 'Registered', value: stats?.registered ?? 0, icon: Inbox, color: 'bg-muted text-muted-foreground', href: '/admin/shipments?status=registered' },
    { label: 'In transit', value: stats?.inTransit ?? 0, icon: TrendingUp, color: 'bg-info/10 text-info', href: '/admin/shipments?status=inTransit' },
    { label: 'Out for delivery', value: stats?.outForDelivery ?? 0, icon: Truck, color: 'bg-secondary/10 text-secondary', href: '/admin/shipments?status=outForDelivery' },
    { label: 'Delivered', value: stats?.delivered ?? 0, icon: CheckCircle, color: 'bg-success/10 text-success', href: '/admin/shipments?status=delivered' },
    { label: 'Delayed', value: stats?.delayed ?? 0, icon: Clock, color: 'bg-warning/10 text-warning', href: '/admin/shipments?status=delayed' },
    { label: 'Exceptions', value: stats?.exception ?? 0, icon: AlertTriangle, color: 'bg-destructive/10 text-destructive', href: '/admin/shipments?status=exception' },
    { label: 'Cancelled', value: stats?.cancelled ?? 0, icon: XCircle, color: 'bg-muted text-muted-foreground', href: '/admin/shipments?status=cancelled' },
  ];
  const actions = [
    can('shipments.write') && { label: 'Create new shipment', href: '/admin/shipments/new', icon: Package },
    can('couriers.manage') && { label: 'Manage couriers', href: '/admin/couriers', icon: Truck },
    { label: 'View all shipments', href: '/admin/shipments', icon: Clock },
    can('reports.view') && { label: 'Reports & analytics', href: '/admin/reports', icon: PackageCheck },
  ].filter(Boolean) as { label: string; href: string; icon: React.ElementType }[];

  return (
    <>
      <Helmet><title>Dashboard — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <h1 className="sr-only">TRANSVORA Admin Dashboard</h1>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Operations overview</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage shipments, customer support and customer communications.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can('shipments.write') && <Link to="/admin/shipments/new" className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-secondary text-secondary-foreground"><Package size={14}/>New shipment</Link>}
          {can('notifications.read') && <Link to="/admin/messages" className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><MessageSquare size={14}/>Messages</Link>}
          {can('notifications.read') && <Link to="/admin/email" className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><MailPlus size={14}/>Compose email</Link>}
          <button onClick={() => void fetchStats()} disabled={loading} className="inline-flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground border border-border rounded-lg hover:bg-muted disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/>Refresh</button>
        </div>
      </div>
      {error && <div role="alert" className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm mb-6">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 mb-8">
        {cards.map((c) => <StatCard key={c.label} {...c} loading={loading} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3">Quick actions</h3>
          <div className="flex flex-col gap-1">
            {actions.map(({ label, href, icon: Icon }) => (
              <Link key={href} to={href} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-muted group">
                <span className="flex items-center gap-3 text-sm"><Icon size={15} className="text-muted-foreground" />{label}</span>
                <ArrowRight size={13} className="text-muted-foreground group-hover:text-foreground" />
              </Link>
            ))}
          </div>
        </section>
        <div className="lg:col-span-2"><RecentList title="Recently created" rows={stats?.recentCreated ?? []} empty="No shipments yet." /></div>
        <RecentList title="Recently updated" rows={stats?.recentUpdated ?? []} empty="Nothing updated yet." />
        <RecentList title="Recently delivered" rows={stats?.recentDelivered ?? []} empty="No deliveries yet." />
        <RecentList title="Delayed & exceptions" rows={stats?.recentExceptions ?? []} empty="No shipments need attention." />
        {can('audit.view') && (
          <section className="bg-card border border-border rounded-xl p-5 lg:col-span-3">
            <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-semibold">Recent admin activity</h3><Link to="/admin/audit-logs" className="text-xs text-secondary hover:underline">View audit log</Link></div>
            {!stats?.recentActivity?.length ? <p className="text-sm text-muted-foreground">No activity recorded yet.</p> : (
              <ul className="divide-y divide-border">
                {stats.recentActivity.map((a) => (
                  <li key={a.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span><span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{a.action}</span>{a.entityId && <span className="ml-2 text-muted-foreground">{a.entityId}</span>}</span>
                    <span className="text-xs text-muted-foreground">{a.adminEmail ?? 'system'} · {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute>
      <AdminLayout title="Dashboard"><DashboardContent /></AdminLayout>
    </ProtectedRoute>
  );
}
