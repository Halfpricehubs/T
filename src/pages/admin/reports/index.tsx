import { useState, useEffect, useCallback, type ElementType, type ReactNode } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { admin_reports } from 'virtual:content';
import {
  BarChart2, Download, Loader2, TrendingUp,
  Package, CheckCircle, AlertCircle, Truck,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface StatusRow { status: string; total: number }
interface CourierRow { courierId: number | null; courierName: string | null; courierCode: string | null; total: number }
interface CountryRow { country: string | null; total: number }
interface ServiceRow { serviceType: string | null; total: number }
interface TrendRow { day: string; total: number }

interface ReportData {
  meta: { dateFrom: string; dateTo: string; generatedAt: string };
  summary: {
    totalShipments: number;
    deliveredCount: number;
    deliveryRate: number;
    inTransitCount: number;
    exceptionCount: number;
    delayedCount: number;
  };
  byStatus: StatusRow[];
  byCourier: CourierRow[];
  byOriginCountry: CountryRow[];
  byDestCountry: CountryRow[];
  byServiceType: ServiceRow[];
  trend: TrendRow[];
  deliveryTrend?: TrendRow[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  registered: 'Registered',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  delayed: 'Delayed',
  exception: 'Exception',
  returned: 'Returned',
};

const STATUS_COLORS: Record<string, string> = {
  registered: 'bg-muted-foreground/20 text-muted-foreground',
  picked_up: 'bg-secondary/10 text-secondary',
  in_transit: 'bg-secondary/10 text-secondary',
  out_for_delivery: 'bg-warning/10 text-warning-foreground',
  delivered: 'bg-accent/10 text-accent',
  delayed: 'bg-warning/10 text-warning-foreground',
  exception: 'bg-destructive/10 text-destructive',
  returned: 'bg-muted-foreground/20 text-muted-foreground',
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function yearStart(): string {
  return `${new Date().getFullYear()}-01-01`;
}

function pct(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

// ── Bar component (pure CSS, no canvas) ──────────────────────────────────────

function HBar({ value, max, colorClass }: { value: number; max: number; colorClass: string }) {
  const w = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${w}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-foreground w-8 text-right tabular-nums">{value}</span>
    </div>
  );
}

// ── Trend sparkline (SVG) ─────────────────────────────────────────────────────

function TrendChart({ data }: { data: TrendRow[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">{admin_reports.noData}</p>;
  }

  const W = 600;
  const H = 120;
  const PAD = { top: 12, right: 16, bottom: 28, left: 36 };
  const maxVal = Math.max(...data.map((d) => d.total), 1);
  const xStep = data.length > 1 ? (W - PAD.left - PAD.right) / (data.length - 1) : 0;

  const pts = data.map((d, i) => ({
    x: PAD.left + i * xStep,
    y: PAD.top + (1 - d.total / maxVal) * (H - PAD.top - PAD.bottom),
    day: d.day,
    total: d.total,
  }));

  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L${pts[pts.length - 1].x.toFixed(1)},${(H - PAD.bottom).toFixed(1)} L${PAD.left},${(H - PAD.bottom).toFixed(1)} Z`;

  // Y-axis labels
  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  // X-axis: show first, middle, last
  const xLabels = data.length <= 7
    ? pts
    : [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ minWidth: '280px', height: '120px' }}
        aria-label="Daily shipment trend chart"
        role="img"
      >
        {/* Grid lines */}
        {yTicks.map((v) => {
          const y = PAD.top + (1 - v / maxVal) * (H - PAD.top - PAD.bottom);
          return (
            <g key={v}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
              <text x={PAD.left - 4} y={y + 4} textAnchor="end" fontSize="9" fill="currentColor" fillOpacity="0.4">{v}</text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaD} fill="hsl(var(--secondary))" fillOpacity="0.08" />

        {/* Line */}
        <path d={pathD} fill="none" stroke="hsl(var(--secondary))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {/* Dots */}
        {pts.map((p) => (
          <circle key={p.day} cx={p.x} cy={p.y} r="3" fill="hsl(var(--secondary))" />
        ))}

        {/* X labels */}
        {xLabels.map((p) => (
          <text key={p.day} x={p.x} y={H - 4} textAnchor="middle" fontSize="9" fill="currentColor" fillOpacity="0.5">
            {p.day.slice(5)} {/* MM-DD */}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  children, value, sub, icon: Icon, accent,
}: {
  children: ReactNode;
  value: string | number;
  sub?: string;
  icon: ElementType;
  accent?: string;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-start gap-4">
      <div className={['p-2.5 rounded-lg', accent ?? 'bg-secondary/10'].join(' ')}>
        <Icon size={18} className={accent ? 'text-accent' : 'text-secondary'} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{children}</p>
        <p className="text-2xl font-bold text-foreground mt-0.5 tabular-nums">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────

function SectionCard({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">{heading}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

function ReportsContent() {
  const [dateFrom, setDateFrom] = useState(yearStart());
  const [dateTo, setDateTo] = useState(today());
  const [pendingFrom, setPendingFrom] = useState(yearStart());
  const [pendingTo, setPendingTo] = useState(today());
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/reports?dateFrom=${dateFrom}&dateTo=${dateTo}`);
      const json = await res.json() as ReportData;
      setData(json);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [dateFrom, dateTo]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  function applyFilter() {
    setDateFrom(pendingFrom);
    setDateTo(pendingTo);
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const res = await fetch(`/api/admin/reports?dateFrom=${dateFrom}&dateTo=${dateTo}&format=csv`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transvora-shipments-${dateFrom}-to-${dateTo}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* silent */ }
    finally { setExporting(false); }
  }

  const inputCls = 'px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  const maxStatus = data ? Math.max(...data.byStatus.map((r) => r.total), 1) : 1;
  const maxCourier = data ? Math.max(...data.byCourier.map((r) => r.total), 1) : 1;
  const maxOrigin = data ? Math.max(...data.byOriginCountry.map((r) => r.total), 1) : 1;
  const maxDest = data ? Math.max(...data.byDestCountry.map((r) => r.total), 1) : 1;
  const maxService = data ? Math.max(...data.byServiceType.map((r) => r.total), 1) : 1;

  return (
    <>
      <Helmet>
        <title>Reports & Analytics — TRANSVORA Admin</title>
        <meta name="description" content="Shipment analytics, delivery trends, and CSV export." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Reports & Analytics — TRANSVORA Admin</h1>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <BarChart2 size={20} />
            {admin_reports.pageTitle}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{admin_reports.pageDescription}</p>
        </div>
        <button
          onClick={exportCsv}
          disabled={exporting || loading || !data}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          {admin_reports.filters.exportButton}
        </button>
      </div>

      {/* Date filter */}
      <div className="bg-card border border-border rounded-xl px-5 py-4 mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="dateFrom" className="block text-xs font-medium text-muted-foreground mb-1">
            {admin_reports.filters.dateFromLabel}
          </label>
          <input
            id="dateFrom" type="date" value={pendingFrom}
            onChange={(e) => setPendingFrom(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="dateTo" className="block text-xs font-medium text-muted-foreground mb-1">
            {admin_reports.filters.dateToLabel}
          </label>
          <input
            id="dateTo" type="date" value={pendingTo}
            onChange={(e) => setPendingTo(e.target.value)}
            className={inputCls}
          />
        </div>
        <button
          onClick={applyFilter}
          className="px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
        >
          {admin_reports.filters.applyButton}
        </button>
        {data && (
          <p className="text-xs text-muted-foreground self-center ml-auto">
            Generated {new Date(data.meta.generatedAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={28} className="animate-spin text-muted-foreground" />
          <span className="ml-3 text-muted-foreground text-sm">{admin_reports.loadingText}</span>
        </div>
      ) : !data || data.summary.totalShipments === 0 ? (
        <div className="text-center py-24 text-muted-foreground text-sm">
          {admin_reports.emptyState}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard value={data.summary.totalShipments.toLocaleString()} icon={Package}>
              {admin_reports.summary.totalShipments}
            </StatCard>
            <StatCard
              value={`${data.summary.deliveryRate}%`}
              sub={`${data.summary.deliveredCount.toLocaleString()} delivered`}
              icon={CheckCircle}
              accent="bg-accent/10"
            >
              {admin_reports.summary.deliveryRate}
            </StatCard>
            <StatCard
              value={data.summary.inTransitCount.toLocaleString()}
              sub={`${pct(data.summary.inTransitCount, data.summary.totalShipments)}% of total`}
              icon={Truck}
            >
              {admin_reports.summary.inTransit}
            </StatCard>
            <StatCard
              value={(data.summary.exceptionCount + data.summary.delayedCount).toLocaleString()}
              sub={`${data.summary.exceptionCount} exceptions, ${data.summary.delayedCount} delayed`}
              icon={AlertCircle}
              accent="bg-destructive/10"
            >
              {admin_reports.summary.exceptions}
            </StatCard>
          </div>

          {/* Trend */}
          <SectionCard heading={<span>{admin_reports.sections.trend}</span>}>
            <TrendChart data={data.trend} />
          </SectionCard>
          <SectionCard heading={<span>Delivery completion trend (delivered shipments per day)</span>}>
            {data.deliveryTrend && data.deliveryTrend.length > 0 ? <TrendChart data={data.deliveryTrend} /> : <p className="text-sm text-muted-foreground">No deliveries in this period.</p>}
          </SectionCard>

          {/* Two-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By status */}
            <SectionCard heading={<span>{admin_reports.sections.byStatus}</span>}>
              <div className="flex flex-col gap-3">
                {data.byStatus.map((row) => (
                  <div key={row.status} className="flex items-center gap-3">
                    <span className={['text-xs font-medium px-2 py-0.5 rounded-full shrink-0 w-32 text-center', STATUS_COLORS[row.status] ?? 'bg-muted text-muted-foreground'].join(' ')}>
                      {STATUS_LABELS[row.status] ?? row.status}
                    </span>
                    <HBar value={row.total} max={maxStatus} colorClass="bg-secondary" />
                    <span className="text-xs text-muted-foreground w-8 text-right tabular-nums shrink-0">
                      {pct(row.total, data.summary.totalShipments)}%
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* By courier */}
            <SectionCard heading={<span>{admin_reports.sections.byCourier}</span>}>
              {data.byCourier.length === 0 ? (
                <p className="text-sm text-muted-foreground">{admin_reports.noData}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data.byCourier.map((row) => (
                    <div key={row.courierId ?? 'none'} className="flex items-center gap-3">
                      <span className="text-xs text-foreground font-medium shrink-0 w-32 truncate" title={row.courierName ?? 'Unknown'}>
                        {row.courierName ?? 'Unassigned'}
                      </span>
                      <HBar value={row.total} max={maxCourier} colorClass="bg-primary" />
                      <span className="text-xs text-muted-foreground w-8 text-right tabular-nums shrink-0">
                        {pct(row.total, data.summary.totalShipments)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* By origin country */}
            <SectionCard heading={<span>{admin_reports.sections.byOrigin}</span>}>
              {data.byOriginCountry.length === 0 ? (
                <p className="text-sm text-muted-foreground">{admin_reports.noData}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data.byOriginCountry.slice(0, 10).map((row) => (
                    <div key={row.country} className="flex items-center gap-3">
                      <span className="text-xs text-foreground font-medium shrink-0 w-32 truncate">{row.country}</span>
                      <HBar value={row.total} max={maxOrigin} colorClass="bg-accent" />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* By destination country */}
            <SectionCard heading={<span>{admin_reports.sections.byDestination}</span>}>
              {data.byDestCountry.length === 0 ? (
                <p className="text-sm text-muted-foreground">{admin_reports.noData}</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data.byDestCountry.slice(0, 10).map((row) => (
                    <div key={row.country} className="flex items-center gap-3">
                      <span className="text-xs text-foreground font-medium shrink-0 w-32 truncate">{row.country}</span>
                      <HBar value={row.total} max={maxDest} colorClass="bg-secondary" />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          {/* Service type */}
          {data.byServiceType.length > 0 && (
            <SectionCard heading={<span>{admin_reports.sections.byService}</span>}>
              <div className="flex flex-col gap-3 max-w-lg">
                {data.byServiceType.map((row) => (
                  <div key={row.serviceType} className="flex items-center gap-3">
                    <span className="text-xs text-foreground font-medium shrink-0 w-40 truncate">{row.serviceType}</span>
                    <HBar value={row.total} max={maxService} colorClass="bg-primary" />
                    <span className="text-xs text-muted-foreground w-8 text-right tabular-nums shrink-0">
                      {pct(row.total, data.summary.totalShipments)}%
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* Trend icon footer */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <TrendingUp size={13} />
            <span>
              Showing data from {new Date(data.meta.dateFrom).toLocaleDateString('en-GB', { dateStyle: 'medium' })} to {new Date(data.meta.dateTo).toLocaleDateString('en-GB', { dateStyle: 'medium' })}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminReportsPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Reports"
        breadcrumb={[{ label: 'Reports & Analytics' }]}
      >
        <ReportsContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
