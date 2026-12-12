import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import {
  Plus, Search, Building2, MapPin, Package, Archive, ArchiveRestore, Loader2, Edit,
} from 'lucide-react';

interface CustomerRow {
  id: number;
  fullName: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  isArchived: number;
  createdAt: string | null;
  shipmentCount: number;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

function CustomerAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0">
      <span className="text-primary-foreground text-xs font-bold">{initials}</span>
    </div>
  );
}

function CustomersContent() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        archived: showArchived ? '1' : '0',
        page: String(page),
        limit: '20',
      });
      const res = await fetch(`/api/admin/customers?${params}`);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json() as { customers: CustomerRow[]; pagination: Pagination };
      setCustomers(data.customers);
      setPagination(data.pagination);
    } catch { setError('Could not load customers.'); }
    finally { setLoading(false); }
  }, [debouncedSearch, showArchived, page]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  async function toggleArchive(customer: CustomerRow) {
    setTogglingId(customer.id);
    try {
      const newVal = customer.isArchived === 1 ? 0 : 1;
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: newVal }),
      });
      if (res.ok) fetchCustomers();
    } catch { /* silent */ }
    finally { setTogglingId(null); }
  }

  return (
    <>
      <Helmet>
        <title>Customers — TRANSVORA Admin</title>
        <meta name="description" content="Manage customer records for TRANSVORA." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Customers — TRANSVORA Admin</h1>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Customers</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{pagination.total} record{pagination.total !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/admin/customers/new"
          className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
          <Plus size={15} />
          Add Customer
        </Link>
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, company, email, city, country…"
            className="w-full pl-9 pr-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          onClick={() => { setShowArchived((v) => !v); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2 text-sm border rounded-lg transition-colors ${
            showArchived
              ? 'border-warning/40 bg-warning/10 text-warning-foreground'
              : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}>
          <Archive size={14} />
          {showArchived ? 'Showing archived' : 'Show archived'}
        </button>
      </div>

      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={22} className="animate-spin text-muted-foreground" />
          </div>
        ) : customers.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground text-sm">
            {debouncedSearch ? 'No customers match your search.' : showArchived ? 'No archived customers.' : 'No customers yet. Add your first customer.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Customer</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Location</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Shipments</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => (
                  <tr key={c.id} className={`hover:bg-muted/30 transition-colors ${c.isArchived ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <CustomerAvatar name={c.fullName} />
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{c.fullName}</p>
                          {c.companyName && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                              <Building2 size={10} />
                              {c.companyName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {(c.city || c.country) ? (
                        <span className="flex items-center gap-1 text-muted-foreground text-xs">
                          <MapPin size={11} />
                          {[c.city, c.country].filter(Boolean).join(', ')}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/40 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Package size={11} />
                        {c.shipmentCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        c.isArchived
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-accent/15 text-accent'
                      }`}>
                        {c.isArchived ? 'Archived' : 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <Link to={`/admin/customers/${c.id}`}
                          className="text-xs text-muted-foreground hover:text-secondary transition-colors">
                          View
                        </Link>
                        <Link to={`/admin/customers/${c.id}/edit`}
                          className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                          <Edit size={13} />
                        </Link>
                        <button onClick={() => toggleArchive(c)} disabled={togglingId === c.id}
                          className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
                          title={c.isArchived ? 'Unarchive' : 'Archive'}>
                          {togglingId === c.id
                            ? <Loader2 size={13} className="animate-spin" />
                            : c.isArchived ? <ArchiveRestore size={13} /> : <Archive size={13} />
                          }
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
          <span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} records</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-40 transition-colors">
              Previous
            </button>
            <button onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
              className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-40 transition-colors">
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminCustomersPage() {
  return (
    <ProtectedRoute>
      <AdminLayout title="Customers" breadcrumb={[{ label: 'Customers' }]}>
        <CustomersContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
