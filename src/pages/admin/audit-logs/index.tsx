import { useState, useEffect, useCallback } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { admin_audit_logs } from 'virtual:content';
import { ShieldCheck, Loader2, ChevronLeft, ChevronRight, Lock } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AuditLog {
  id: number;
  adminId: string | null;
  adminEmail: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  detail: string | null;
  category?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string | null;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

// ── Action badge colours ──────────────────────────────────────────────────────

function actionColor(action: string): string {
  if (action.includes('create') || action.includes('setup')) return 'bg-accent/10 text-accent';
  if (action.includes('update') || action.includes('edit') || action.includes('settings')) return 'bg-secondary/10 text-secondary';
  if (action.includes('delete') || action.includes('archive')) return 'bg-destructive/10 text-destructive';
  if (action.includes('login') || action.includes('auth') || action.includes('signout')) return 'bg-warning/10 text-warning-foreground';
  if (action.includes('send') || action.includes('notification')) return 'bg-info/10 text-info-foreground';
  return 'bg-muted text-muted-foreground';
}

// ── Page content ──────────────────────────────────────────────────────────────

function AuditLogsContent() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 50, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({ action: '', entity: '', adminEmail: '', dateFrom: '', dateTo: '' });
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '50' });
      if (appliedFilters.action) params.set('action', appliedFilters.action);
      if (appliedFilters.entity) params.set('entity', appliedFilters.entity);
      if (appliedFilters.adminEmail) params.set('adminEmail', appliedFilters.adminEmail);
      if (appliedFilters.dateFrom) params.set('dateFrom', appliedFilters.dateFrom);
      if (appliedFilters.dateTo) params.set('dateTo', appliedFilters.dateTo);

      const res = await fetch(`/api/admin/audit-logs?${params}`);
      const data = await res.json() as { logs: AuditLog[]; pagination: Pagination };
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [page, appliedFilters]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  function applyFilters() {
    setAppliedFilters({ action, entity, adminEmail, dateFrom, dateTo });
    setPage(1);
  }

  function clearFilters() {
    setAction(''); setEntity(''); setAdminEmail(''); setDateFrom(''); setDateTo('');
    setAppliedFilters({ action: '', entity: '', adminEmail: '', dateFrom: '', dateTo: '' });
    setPage(1);
  }

  const inputCls = 'px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring w-full';

  return (
    <>
      <Helmet>
        <title>Audit Logs — TRANSVORA Admin</title>
        <meta name="description" content="Full administrator activity trail." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Audit Logs — TRANSVORA Admin</h1>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ShieldCheck size={20} />
            {admin_audit_logs.pageTitle}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{admin_audit_logs.pageDescription}</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground bg-muted border border-border px-3 py-1.5 rounded-full">
          <Lock size={11} />
          {admin_audit_logs.readOnlyBadge}
        </span>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl px-5 py-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{admin_audit_logs.filters.dateFromLabel}</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{admin_audit_logs.filters.dateToLabel}</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{admin_audit_logs.filters.actionLabel}</label>
            <input type="text" value={action} onChange={(e) => setAction(e.target.value)} placeholder={admin_audit_logs.filters.actionPlaceholder} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{admin_audit_logs.filters.entityLabel}</label>
            <input type="text" value={entity} onChange={(e) => setEntity(e.target.value)} placeholder={admin_audit_logs.filters.entityPlaceholder} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{admin_audit_logs.filters.adminLabel}</label>
            <input type="text" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder={admin_audit_logs.filters.adminPlaceholder} className={inputCls} />
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <button onClick={applyFilters} className="px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity">
            {admin_audit_logs.filters.applyButton}
          </button>
          <button onClick={clearFilters} className="px-4 py-2 bg-muted text-muted-foreground text-sm font-medium rounded-lg hover:bg-border transition-colors">
            {admin_audit_logs.filters.clearButton}
          </button>
          {pagination.total > 0 && (
            <span className="text-xs text-muted-foreground ml-auto">{pagination.total.toLocaleString()} entries</span>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground text-sm">{admin_audit_logs.emptyState}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{admin_audit_logs.table.colTimestamp}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">{admin_audit_logs.table.colAdmin}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{admin_audit_logs.table.colAction}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">{admin_audit_logs.table.colEntity}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">{admin_audit_logs.table.colDetail}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden xl:table-cell">{admin_audit_logs.table.colIP}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs text-muted-foreground font-mono">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'medium' })
                          : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="text-xs text-foreground">{log.adminEmail ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-mono font-medium px-2 py-0.5 rounded ${actionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {log.entity ? (
                        <span className="text-xs text-foreground">
                          {log.entity}
                          {log.entityId ? <span className="text-muted-foreground ml-1">#{log.entityId}</span> : null}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">{admin_audit_logs.table.noEntity}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell max-w-xs">
                      <span className="text-xs text-muted-foreground truncate block" title={log.detail ?? ''}>
                        {log.detail ?? (log.previousValue || log.newValue ? '' : admin_audit_logs.table.noDetail)}
                      </span>
                      {(log.previousValue || log.newValue) && (
                        <details className="text-xs mt-1">
                          <summary className="cursor-pointer text-secondary">View change</summary>
                          {log.previousValue && <p className="mt-1 break-all"><span className="font-semibold">Before:</span> <code>{log.previousValue}</code></p>}
                          {log.newValue && <p className="mt-1 break-all"><span className="font-semibold">After:</span> <code>{log.newValue}</code></p>}
                        </details>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden xl:table-cell">
                      <span className="text-xs font-mono text-muted-foreground">{log.ipAddress ?? admin_audit_logs.table.noIP}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={14} />
              {admin_audit_logs.pagination.previous}
            </button>
            <span className="text-xs text-muted-foreground">
              {admin_audit_logs.pagination.pageOf
                .replace('{page}', String(pagination.page))
                .replace('{total}', String(pagination.totalPages))}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page >= pagination.totalPages}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {admin_audit_logs.pagination.next}
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Audit Logs"
        breadcrumb={[{ label: 'Audit Logs' }]}
      >
        <AuditLogsContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
