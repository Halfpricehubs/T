import { useState, useEffect, useCallback, type FormEvent, type ElementType } from 'react';
import { admin_notifications } from 'virtual:content';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import {
  Bell, Send, History, Eye, Copy, Check, Loader2, AlertCircle,
  CheckCircle, XCircle, ChevronDown, Zap, Save, ToggleLeft, ToggleRight,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface NotificationLog {
  id: number;
  transvRef: string | null;
  triggerStatus: string;
  recipientEmail: string | null;
  recipientName: string | null;
  status: 'sent' | 'failed' | 'skipped';
  failureReason: string | null;
  messageId: string | null;
  sentAt: string | null;
}

interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const STATUSES = [
  { value: 'registered', label: 'Registered' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
];

// ── Template Preview Panel ────────────────────────────────────────────────────

function TemplatePreview() {
  const [status, setStatus] = useState('in_transit');
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'html' | 'text' | 'fallback'>('html');
  const [copied, setCopied] = useState(false);

  const fetchPreview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/notifications/preview?status=${status}`);
      const data = await res.json() as PreviewData;
      setPreview(data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [status]);

  useEffect(() => { fetchPreview(); }, [fetchPreview]);

  async function copyFallback() {
    if (!preview) return;
    await navigator.clipboard.writeText(preview.fallback);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Eye size={15} />
          {admin_notifications.templatePreview.heading}
        </h3>
        <div className="flex items-center gap-2">
          <label htmlFor="previewStatus" className="text-xs text-muted-foreground">{admin_notifications.templatePreview.statusLabel}</label>
          <div className="relative">
            <select
              id="previewStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="appearance-none pl-3 pr-8 py-1.5 text-xs border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-border">
        {(['html', 'text', 'fallback'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === t
                ? 'border-b-2 border-secondary text-secondary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t === 'html' ? admin_notifications.templatePreview.tabs.html : t === 'text' ? admin_notifications.templatePreview.tabs.text : admin_notifications.templatePreview.tabs.fallback}
          </button>
        ))}
      </div>

      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : preview ? (
          <>
            {preview.subject && (
              <p className="text-xs text-muted-foreground mb-3">
                <span className="font-medium">{admin_notifications.templatePreview.subjectPrefix}</span> {preview.subject}
              </p>
            )}
            {tab === 'html' ? (
              <div className="border border-border rounded-lg overflow-hidden bg-white">
                <iframe
                  srcDoc={preview.html}
                  title="Email preview"
                  className="w-full"
                  style={{ height: '480px', border: 'none' }}
                  sandbox="allow-same-origin"
                />
              </div>
            ) : tab === 'text' ? (
              <pre className="text-xs text-foreground bg-muted rounded-lg p-4 whitespace-pre-wrap font-mono overflow-auto max-h-80">
                {preview.text}
              </pre>
            ) : (
              <div className="relative">
                <pre className="text-xs text-foreground bg-muted rounded-lg p-4 whitespace-pre-wrap font-mono overflow-auto max-h-80 pr-16">
                  {preview.fallback}
                </pre>
                <button
                  onClick={copyFallback}
                  className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  {copied ? <Check size={12} className="text-accent" /> : <Copy size={12} />}
                  {copied ? admin_notifications.templatePreview.copiedButton : admin_notifications.templatePreview.copyButton}
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}

// ── Send Notification Form ────────────────────────────────────────────────────

function SendNotificationForm({ onSent }: { onSent: () => void }) {
  const [form, setForm] = useState({
    shipmentRef: typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('ref') ?? '') : '',
    recipientEmail: '',
    recipientName: '',
    status: 'in_transit',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; fallback?: string } | null>(null);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setResult(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/admin/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { ok: boolean; sent?: boolean; error?: string; fallback?: string };
      if (data.ok) {
        setResult({ ok: true, message: 'Notification sent successfully.' });
        onSent();
      } else {
        setResult({ ok: false, message: data.error ?? 'Send failed.', fallback: data.fallback });
      }
    } catch {
      setResult({ ok: false, message: 'An unexpected error occurred.' });
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Send size={15} />
          {admin_notifications.sendForm.heading}
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">{admin_notifications.sendForm.description}</p>
      </div>
      <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="shipmentRef" className="block text-xs font-medium text-muted-foreground mb-1">
              {admin_notifications.sendForm.fields.shipmentRef} <span className="text-destructive">*</span>
            </label>
            <input
              id="shipmentRef" type="text" required value={form.shipmentRef}
              onChange={(e) => set('shipmentRef', e.target.value)}
              placeholder="TVR-2026-000001" className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="sendStatus" className="block text-xs font-medium text-muted-foreground mb-1">
              {admin_notifications.sendForm.fields.status} <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <select
                id="sendStatus" required value={form.status}
                onChange={(e) => set('status', e.target.value)}
                className={`${inputCls} appearance-none pr-8`}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div>
            <label htmlFor="recipientName" className="block text-xs font-medium text-muted-foreground mb-1">
              {admin_notifications.sendForm.fields.recipientName} <span className="text-destructive">*</span>
            </label>
            <input
              id="recipientName" type="text" required value={form.recipientName}
              onChange={(e) => set('recipientName', e.target.value)}
              placeholder="Jane Smith" className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="recipientEmail" className="block text-xs font-medium text-muted-foreground mb-1">
              {admin_notifications.sendForm.fields.recipientEmail} <span className="text-destructive">*</span>
            </label>
            <input
              id="recipientEmail" type="email" required value={form.recipientEmail}
              onChange={(e) => set('recipientEmail', e.target.value)}
              placeholder="jane@example.com" className={inputCls}
            />
          </div>
        </div>

        {result && (
          <div className={`flex items-start gap-3 rounded-lg px-4 py-3 text-sm ${
            result.ok
              ? 'bg-accent/10 border border-accent/20 text-accent'
              : 'bg-destructive/10 border border-destructive/20 text-destructive'
          }`}>
            {result.ok
              ? <CheckCircle size={15} className="mt-0.5 shrink-0" />
              : <AlertCircle size={15} className="mt-0.5 shrink-0" />
            }
            <div className="min-w-0">
              <p>{result.message}</p>
              {result.fallback && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium">{admin_notifications.sendForm.fallbackToggle}</summary>
                  <pre className="mt-2 text-xs whitespace-pre-wrap font-mono bg-background/50 rounded p-2 border border-destructive/20">
                    {result.fallback}
                  </pre>
                </details>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit" disabled={loading}
            className="flex items-center gap-2 px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {admin_notifications.sendForm.submitButton}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Send History ──────────────────────────────────────────────────────────────

function SendHistory({ refreshKey }: { refreshKey: number }) {
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageSize: 30, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/notifications/history?page=${page}&limit=30`);
      const data = await res.json() as { logs: NotificationLog[]; pagination: Pagination };
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [page, refreshKey]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const statusLabel = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <History size={15} />
          {admin_notifications.history.heading}
          <span className="text-xs font-normal text-muted-foreground">({pagination.total})</span>
        </h3>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          {admin_notifications.history.emptyState}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{admin_notifications.history.columns.shipment}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">{admin_notifications.history.columns.status}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">{admin_notifications.history.columns.recipient}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{admin_notifications.history.columns.result}</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">{admin_notifications.history.columns.sent}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {log.transvRef ?? `#${log.id}`}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-xs text-muted-foreground">{statusLabel(log.triggerStatus)}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <div>
                      <p className="text-xs text-foreground">{log.recipientName ?? '—'}</p>
                      <p className="text-xs text-muted-foreground">{log.recipientEmail ?? '—'}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {log.status === 'sent' ? (
                      <span className="flex items-center gap-1.5 text-xs text-accent font-medium">
                        <CheckCircle size={12} />
                        {admin_notifications.history.resultLabels.sent}
                      </span>
                    ) : log.status === 'failed' ? (
                      <span className="flex items-center gap-1.5 text-xs text-destructive font-medium" title={log.failureReason ?? ''}>
                        <XCircle size={12} />
                        {admin_notifications.history.resultLabels.failed}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">{admin_notifications.history.resultLabels.skipped}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="text-xs text-muted-foreground">
                      {log.sentAt ? new Date(log.sentAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm text-muted-foreground">
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-40 transition-colors text-xs">
              {admin_notifications.history.pagination.previous}
              </button>
            <button onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
              className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-40 transition-colors text-xs">
              {admin_notifications.history.pagination.next}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Automation Rules ──────────────────────────────────────────────────────────

interface NotificationRule {
  status: string;
  label: string;
  enabled: boolean;
  customSubject: string;
  customBodyNote: string;
  recipientMode: string;
}

interface PreviewData {
  subject: string;
  html: string;
  text: string;
  fallback: string;
}

function AutomationRules() {
  const [rules, setRules] = useState<NotificationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expandedStatus, setExpandedStatus] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    fetch('/api/admin/notification-rules')
      .then((r) => r.json())
      .then((data: { rules: NotificationRule[] }) => {
        setRules(data.rules);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  function updateRule(status: string, patch: Partial<NotificationRule>) {
    setRules((prev) => prev.map((r) => r.status === status ? { ...r, ...patch } : r));
    setSaved(false);
  }

  async function fetchPreview(status: string) {
    setPreviewStatus(status);
    setPreviewLoading(true);
    setPreview(null);
    try {
      const res = await fetch(`/api/admin/notifications/preview?status=${status}`);
      const data = await res.json() as PreviewData;
      setPreview(data);
    } catch { /* silent */ }
    finally { setPreviewLoading(false); }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fetch('/api/admin/notification-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rules }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch { /* silent */ }
    finally { setSaving(false); }
  }

  const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  const enabledCount = rules.filter((r) => r.enabled).length;

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-xl flex items-center justify-center py-16">
        <Loader2 size={22} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Zap size={15} className="text-secondary" />
            Automation Rules
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {enabledCount} of {rules.length} statuses will trigger an automatic email when a shipment changes to that status.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : saved ? <Check size={13} /> : <Save size={13} />}
          {saved ? 'Saved!' : 'Save Rules'}
        </button>
      </div>

      {/* How it works callout */}
      <div className="mx-5 mt-4 mb-2 flex items-start gap-3 bg-secondary/5 border border-secondary/20 rounded-lg px-4 py-3">
        <Zap size={14} className="text-secondary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          When a rule is <span className="font-semibold text-foreground">enabled</span>, TRANSVORA automatically emails the shipment recipient the moment an admin changes the shipment status — no manual send needed. The recipient email is resolved from the linked customer record.
        </p>
      </div>

      {/* Rules list */}
      <div className="divide-y divide-border px-5 pb-5 mt-3">
        {rules.map((rule) => {
          const isExpanded = expandedStatus === rule.status;
          return (
            <div key={rule.status} className="py-4">
              {/* Row header */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Toggle */}
                <button
                  onClick={() => updateRule(rule.status, { enabled: !rule.enabled })}
                  className={`shrink-0 transition-colors ${rule.enabled ? 'text-accent' : 'text-muted-foreground'}`}
                  title={rule.enabled ? 'Disable' : 'Enable'}
                >
                  {rule.enabled
                    ? <ToggleRight size={28} />
                    : <ToggleLeft size={28} />
                  }
                </button>

                {/* Status label + badge */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground">{rule.label}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      rule.enabled
                        ? 'bg-accent/10 text-accent'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {rule.enabled ? 'Auto-send ON' : 'Off'}
                    </span>
                    {rule.customSubject && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/10 text-secondary font-medium">Custom subject</span>
                    )}
                  </div>
                  {rule.enabled && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Sends to: <span className="font-medium text-foreground capitalize">{rule.recipientMode}</span>
                    </p>
                  )}
                </div>

                {/* Expand / Preview buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => { void fetchPreview(rule.status); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                  >
                    <Eye size={12} />
                    Preview
                  </button>
                  <button
                    onClick={() => setExpandedStatus(isExpanded ? null : rule.status)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                  >
                    Customize
                    <ChevronDown size={12} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Expanded customization */}
              {isExpanded && (
                <div className="mt-4 pl-9 flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Custom Subject Line
                        <span className="ml-1 font-normal opacity-70">(leave blank for default)</span>
                      </label>
                      <input
                        type="text"
                        value={rule.customSubject}
                        onChange={(e) => updateRule(rule.status, { customSubject: e.target.value })}
                        placeholder={`e.g. Your shipment {ref} is now {status}`}
                        className={inputCls}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Use <code className="bg-muted px-1 rounded">{'{ref}'}</code> and <code className="bg-muted px-1 rounded">{'{status}'}</code> as placeholders.</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Recipient
                      </label>
                      <div className="relative">
                        <select
                          value={rule.recipientMode}
                          onChange={(e) => updateRule(rule.status, { recipientMode: e.target.value })}
                          className={`${inputCls} appearance-none pr-8`}
                        >
                          <option value="recipient">Shipment Recipient</option>
                          <option value="sender">Shipment Sender</option>
                          <option value="both">Both Sender & Recipient</option>
                        </select>
                        <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Email is resolved from the linked customer record.</p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">
                      Additional Note
                      <span className="ml-1 font-normal opacity-70">(appended below the tracking button)</span>
                    </label>
                    <textarea
                      value={rule.customBodyNote}
                      onChange={(e) => updateRule(rule.status, { customBodyNote: e.target.value })}
                      rows={3}
                      placeholder="e.g. Please ensure someone is available to receive the package."
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Inline preview drawer */}
      {previewStatus && (
        <div className="border-t border-border">
          <div className="px-5 py-3 bg-muted/40 flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              Live Preview — {rules.find((r) => r.status === previewStatus)?.label}
            </span>
            <button onClick={() => { setPreviewStatus(null); setPreview(null); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Close ✕
            </button>
          </div>
          <div className="p-5">
            {previewLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 size={20} className="animate-spin text-muted-foreground" />
              </div>
            ) : preview ? (
              <>
                <p className="text-xs text-muted-foreground mb-3">
                  <span className="font-medium">Subject:</span> {preview.subject}
                </p>
                <div className="border border-border rounded-lg overflow-hidden bg-white">
                  <iframe
                    srcDoc={preview.html}
                    title="Email preview"
                    className="w-full"
                    style={{ height: '460px', border: 'none' }}
                    sandbox="allow-same-origin"
                  />
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function NotificationsContent() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'preview' | 'automation' | 'send' | 'history'>('automation');

  const tabs: { id: typeof activeTab; label: string; icon: ElementType }[] = [
    { id: 'automation', label: 'Automation Rules', icon: Zap },
    { id: 'preview', label: 'Template Preview', icon: Eye },
    { id: 'send', label: 'Send Manually', icon: Send },
    { id: 'history', label: 'Send History', icon: History },
  ];

  return (
    <>
      <Helmet>
        <title>Notifications — TRANSVORA Admin</title>
        <meta name="description" content="Send and manage shipment status email notifications." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Notifications — TRANSVORA Admin</h1>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Bell size={20} />
            {admin_notifications.pageTitle}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {admin_notifications.pageDescription}
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-muted p-1 rounded-xl w-fit mb-6 flex-wrap">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'automation' && <AutomationRules />}
      {activeTab === 'preview' && <TemplatePreview />}
      {activeTab === 'send' && <SendNotificationForm onSent={() => { setRefreshKey((k) => k + 1); setActiveTab('history'); }} />}
      {activeTab === 'history' && <SendHistory refreshKey={refreshKey} />}
    </>
  );
}

export default function AdminNotificationsPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Notifications"
        breadcrumb={[{ label: 'Notifications' }]}
      >
        <NotificationsContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
