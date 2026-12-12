import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { StatusBadge } from '@/components/StatusBadge';
import { ALL_STATUSES, getStatusConfig } from '@/lib/shipment-status';
import { useAdminMe } from '@/lib/admin-api';
import { Plus, Search, ChevronLeft, ChevronRight, ArrowUpDown, ExternalLink, Download } from 'lucide-react';

interface ShipmentRow {
  id: number;
  transvRef: string;
  status: string;
  courierTrackingNumber: string | null;
  customerName: string | null;
  publicTrackingEnabled: number;
  senderCity: string | null;
  senderCountry: string | null;
  recipientName: string | null;
  recipientCity: string | null;
  recipientCountry: string | null;
  serviceType: string | null;
  estimatedDelivery: string | null;
  createdAt: string | null;
  courierName: string | null;
}

interface ApiResponse {
  shipments: ShipmentRow[];
  total: number;
  page: number;
  pages: number;
}

function ShipmentsContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { can } = useAdminMe();
  const [courierList, setCourierList] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => { fetch('/api/couriers').then((r) => r.json()).then((d: { couriers: { id: number; name: string }[] }) => setCourierList(d.couriers)).catch(() => undefined); }, []);

  const search = searchParams.get('search') ?? '';
  const status = searchParams.get('status') ?? '';
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const courierId = searchParams.get('courierId') ?? '';
  const createdFrom = searchParams.get('createdFrom') ?? '';
  const createdTo = searchParams.get('createdTo') ?? '';
  const archived = searchParams.get('archived') ?? '';
  const sortBy = searchParams.get('sortBy') ?? 'createdAt';
  const sortDir = searchParams.get('sortDir') ?? 'desc';

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', sortBy, sortDir });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (courierId) params.set('courierId', courierId);
      if (createdFrom) params.set('createdFrom', createdFrom);
      if (createdTo) params.set('createdTo', createdTo);
      if (archived) params.set('archived', archived);
      const res = await fetch(`/api/admin/shipments?${params}`);
      if (!res.ok) throw new Error('Failed');
      setData(await res.json() as ApiResponse);
    } catch { setError('Could not load shipments.'); }
    finally { setLoading(false); }
  }, [page, search, status, courierId, createdFrom, createdTo, archived, sortBy, sortDir]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function setParam(key: string, value: string) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== 'page') next.delete('page');
      return next;
    });
  }

  function toggleSort(col: string) {
    if (sortBy === col) {
      setParam('sortDir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('sortBy', col); next.set('sortDir', 'desc'); next.delete('page');
        return next;
      });
    }
  }

  const SortBtn = ({ col, label }: { col: string; label: string }) => (
    <button onClick={() => toggleSort(col)}
      className="flex items-center gap-1 hover:text-foreground transition-colors">
      {label}
      <ArrowUpDown size={12} className={sortBy === col ? 'text-secondary' : 'text-muted-foreground/50'} />
    </button>
  );

  return (
    <>
      <Helmet>
        <title>Shipments — TRANSVORA Admin</title>
        <meta name="description" content="Manage all TRANSVORA shipments." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <h1 className="sr-only">All Shipments — TRANSVORA Admin</h1>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">All Shipments</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {data ? `${Number(data.total).toLocaleString()} total` : 'Loading…'}
          </p>
        </div>
        <div className="flex gap-2">
          {can('reports.view') && (
            <a href={`/api/admin/shipments?format=csv${search ? `&search=${encodeURIComponent(search)}` : ''}${status ? `&status=${status}` : ''}${courierId ? `&courierId=${courierId}` : ''}${archived ? `&archived=${archived}` : ''}`}
              className="flex items-center gap-2 px-4 py-2 border border-border text-sm font-medium rounded-lg hover:bg-muted"><Download size={15} />Export CSV</a>
          )}
          {can('shipments.write') && (
            <Link to="/admin/shipments/new"
              className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
              <Plus size={15} />
              New Shipment
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input type="text" placeholder="Search reference, tracking no., name, city, courier…" aria-label="Search shipments" value={search}
            onChange={(e) => setParam('search', e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <select value={status} onChange={(e) => setParam('status', e.target.value)}
          className="px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{getStatusConfig(s).label}</option>
          ))}
        </select>
        <select value={courierId} onChange={(e) => setParam('courierId', e.target.value)} aria-label="Filter by courier"
          className="px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">All couriers</option>
          {courierList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="date" value={createdFrom} onChange={(e) => setParam('createdFrom', e.target.value)} aria-label="Created from" className="px-3 py-2 text-sm border border-input rounded-lg bg-background" />
        <input type="date" value={createdTo} onChange={(e) => setParam('createdTo', e.target.value)} aria-label="Created to" className="px-3 py-2 text-sm border border-input rounded-lg bg-background" />
        <select value={archived} onChange={(e) => setParam('archived', e.target.value)} aria-label="Archive filter"
          className="px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground">
          <option value="">Active</option>
          <option value="1">Archived</option>
        </select>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                  <SortBtn col="transvRef" label="Reference" />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">
                  <SortBtn col="status" label="Status" />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Tracking no.</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Recipient</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">Courier</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden lg:table-cell">
                  <SortBtn col="estimatedDelivery" label="Est. Delivery" />
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden xl:table-cell">
                  <SortBtn col="createdAt" label="Created" />
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse rounded w-24" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data?.shipments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground text-sm">
                    No shipments found.
                  </td>
                </tr>
              ) : (
                data?.shipments.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/admin/shipments/${s.transvRef}`}
                        className="font-mono font-semibold text-secondary hover:underline text-xs">
                        {s.transvRef}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} size="xs" />
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <p className="font-mono text-xs text-foreground truncate max-w-[140px]">{s.courierTrackingNumber ?? '—'}</p>
                      <p className="text-xs text-muted-foreground">{[s.senderCity, s.senderCountry].filter(Boolean).join(', ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <p className="font-medium text-foreground truncate max-w-[140px]">{s.recipientName ?? '—'}</p>
                      <p className="text-xs text-muted-foreground">{[s.recipientCity, s.recipientCountry].filter(Boolean).join(', ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{s.courierName ?? '—'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{s.estimatedDelivery ?? '—'}</td>
                    <td className="px-4 py-3 hidden xl:table-cell text-muted-foreground text-xs">
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/admin/shipments/${s.transvRef}`}
                        className="text-muted-foreground hover:text-foreground transition-colors">
                        <ExternalLink size={14} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Page {data.page} of {data.pages}
            </p>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}
                className="p-1.5 rounded border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                <ChevronLeft size={14} />
              </button>
              <button disabled={page >= data.pages} onClick={() => setParam('page', String(page + 1))}
                className="p-1.5 rounded border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default function AdminShipmentsPage() {
  return (
    <ProtectedRoute>
      <AdminLayout title="Shipments" breadcrumb={[{ label: 'Shipments' }]}>
        <ShipmentsContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
