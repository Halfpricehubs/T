import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useParams, useNavigate } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { StatusBadge } from '@/components/StatusBadge';
import { CourierMark } from '@/components/CourierMark';
import { SELECTABLE_STATUSES, STATUS_CATEGORIES, STATUS_CONFIG, getStatusConfig } from '@/lib/shipment-status';
import { COMMON_TIME_ZONES } from '@/lib/countries';
import { apiJson, copyText, useAdminMe } from '@/lib/admin-api';
import { Edit, Plus, Trash2, Eye, EyeOff, ExternalLink, Copy, Check, Loader2, AlertCircle, Printer, Archive, RefreshCw, Mail, Send, Lock } from 'lucide-react';

type S = Record<string, string | number | null>;
interface Ev {
  id: number; title: string | null; status: string; description: string; isPublic: number;
  facility: string | null; city: string | null; stateRegion: string | null; country: string | null; location: string | null;
  eventTime: string; eventDate: string | null; eventClock: string | null; timeZone: string | null; createdByName: string | null;
}
interface EvForm {
  title: string; status: string; description: string; facility: string; city: string; stateRegion: string; country: string;
  eventDate: string; eventClock: string; timeZone: string; isPublic: boolean; setAsCurrent: boolean;
}

const inp = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring';

function Row({ label, value }: { label: string; value: ReactNode }) {
  if (value === null || value === undefined || value === '') return null;
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-sm font-medium text-foreground mt-0.5 break-words">{value}</p></div>;
}
function Card({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return <section className={`bg-card border border-border rounded-xl p-5 ${className}`}><h2 className="text-sm font-semibold text-foreground mb-4">{title}</h2>{children}</section>;
}

function statusSelect(value: string, onChange: (v: string) => void, custom: { key: string; label: string }[], id?: string) {
  return (
    <select id={id} className={inp} value={value} onChange={(e) => onChange(e.target.value)}>
      {STATUS_CATEGORIES.map((cat) => {
        const keys = SELECTABLE_STATUSES.filter((s) => STATUS_CONFIG[s]?.category === cat);
        return keys.length ? <optgroup key={cat} label={cat}>{keys.map((s) => <option key={s} value={s}>{getStatusConfig(s).label}</option>)}</optgroup> : null;
      })}
      {custom.length > 0 && <optgroup label="Custom">{custom.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</optgroup>}
    </select>
  );
}

function Content() {
  const { ref } = useParams<{ ref: string }>();
  const navigate = useNavigate();
  const { can } = useAdminMe();
  const [s, setS] = useState<S | null>(null);
  const [events, setEvents] = useState<Ev[]>([]);
  const [custom, setCustom] = useState<{ key: string; label: string }[]>([]);
  const [tz, setTz] = useState('UTC');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [form, setForm] = useState<EvForm | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const blank = useCallback((): EvForm => {
    const now = new Date();
    return {
      title: '', status: (s?.status as string) && s?.status !== 'draft' ? String(s?.status) : 'in_transit', description: '', facility: '', city: '', stateRegion: '', country: '',
      eventDate: now.toISOString().slice(0, 10), eventClock: now.toISOString().slice(11, 16), timeZone: tz, isPublic: true, setAsCurrent: false,
    };
  }, [s?.status, tz]);

  const load = useCallback(async () => {
    try {
      const d = await apiJson<{ shipment: S; events: Ev[] }>(`/api/admin/shipments/${ref}`);
      setS(d.shipment); setEvents(d.events); setNewStatus(String(d.shipment.status));
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [ref]);

  useEffect(() => {
    void load();
    apiJson<{ statuses: { key: string; label: string; isActive: number }[] }>('/api/admin/statuses').then((d) => setCustom(d.statuses.filter((x) => x.isActive))).catch(() => undefined);
    fetch('/api/site-settings').then((r) => r.json()).then((d: { defaultTimezone?: string }) => setTz(d.defaultTimezone || 'UTC')).catch(() => undefined);
  }, [load]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  const copy = async (label: string, text: string) => { if (await copyText(text)) { setCopied(label); setTimeout(() => setCopied(''), 1800); } };

  async function act(fn: () => Promise<unknown>, ok: string) {
    setError('');
    try { await fn(); flash(ok); await load(); } catch (e) { setError((e as Error).message); }
  }

  async function saveEvent() {
    if (!form) return;
    setSaving(true); setFormError('');
    try {
      const body = { ...form, stateRegion: form.stateRegion };
      if (editId) await apiJson(`/api/admin/shipments/${ref}/events/${editId}`, { method: 'PUT', json: { ...body, setAsCurrent: undefined } });
      else await apiJson(`/api/admin/shipments/${ref}/events`, { method: 'POST', json: body });
      setForm(null); setEditId(null); flash(editId ? 'Event updated.' : 'Event added.'); await load();
    } catch (e) { setFormError((e as Error).message); } finally { setSaving(false); }
  }

  async function deleteEvent(ev: Ev) {
    if (!window.confirm(`Delete the event "${ev.title ?? ev.status}"? This cannot be undone (it is recorded in the audit log).`)) return;
    await act(() => apiJson(`/api/admin/shipments/${ref}/events/${ev.id}?confirm=true`, { method: 'DELETE' }), 'Event deleted.');
  }
  async function deleteShipment() {
    const typed = window.prompt(`This permanently deletes shipment ${ref} and all of its tracking history.\n\nType the reference to confirm:`);
    if (typed !== ref) return;
    try { await apiJson(`/api/admin/shipments/${ref}?confirm=${encodeURIComponent(ref ?? '')}`, { method: 'DELETE' }); navigate('/admin/shipments'); } catch (e) { setError((e as Error).message); }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-muted-foreground" size={24} /></div>;
  if (!s) return <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl px-5 py-4 text-sm">{error || 'Shipment not found.'}</div>;

  const str = (k: string) => (s[k] === null || s[k] === undefined ? '' : String(s[k]));
  const place = (...p: string[]) => p.map(str).filter(Boolean).join(', ');
  const trackingUrl = str('trackingUrl');
  const isDraft = s.status === 'draft';
  const archived = Number(s.isArchived) === 1;
  const mailto = `mailto:?subject=${encodeURIComponent(`Track your shipment ${ref}`)}&body=${encodeURIComponent(`You can track your shipment here:\n${trackingUrl}`)}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`Track your shipment ${ref}: ${trackingUrl}`)}`;

  return (
    <>
      <Helmet><title>{ref} — TRANSVORA Admin</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <h1 className="sr-only">Shipment {ref}</h1>

      {error && <div role="alert" className="mb-4 flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm"><AlertCircle size={16} className="mt-0.5" /><span>{error}</span></div>}
      {msg && <div role="status" className="mb-4 bg-success/10 border border-success/20 text-success rounded-lg px-4 py-3 text-sm">{msg}</div>}

      {/* Header */}
      <div className="bg-card border border-border rounded-xl p-5 mb-5 flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-[16rem]">
          <p className="text-xs text-muted-foreground">TRANSVORA reference</p>
          <p className="font-mono text-2xl font-bold text-foreground">{ref}</p>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <StatusBadge status={str('status')} />
            {archived && <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Archived</span>}
            {Number(s.publicTrackingEnabled) === 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-warning/15 text-warning inline-flex items-center gap-1"><Lock size={11} />Hidden from public tracking</span>}
            {str('courierName') && <span className="inline-flex items-center gap-2 text-sm"><CourierMark name={str('courierName')} logo={str('courierLogo')} size="sm" />{str('courierName')}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          {can('shipments.write') && <Link to={`/admin/shipments/${ref}/edit`} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Edit size={14} />Edit</Link>}
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Printer size={14} />Print</button>
          {!isDraft && <a href={`/track/${str('shareSlug') || ref}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><ExternalLink size={14} />Public page</a>}
          {can('shipments.write') && <button type="button" onClick={() => void act(() => apiJson(`/api/admin/shipments/${ref}/archive`, { method: 'POST', json: { archived: !archived } }), archived ? 'Shipment restored.' : 'Shipment archived.')} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Archive size={14} />{archived ? 'Restore' : 'Archive'}</button>}
          {can('shipments.delete') && <button type="button" onClick={() => void deleteShipment()} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-destructive/40 text-destructive rounded-lg hover:bg-destructive/10"><Trash2 size={14} />Delete</button>}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 flex flex-col gap-5">
          <Card title="Shipment details">
            <div className="grid sm:grid-cols-2 gap-4">
              <Row label="Original courier tracking number" value={str('courierTrackingNumber')} />
              <Row label="Courier service" value={str('courierService')} />
              <Row label="Shipment type" value={str('shipmentType')} />
              <Row label="Service type" value={str('serviceType')} />
              <Row label="Priority" value={str('priority')} />
              <Row label="Internal reference" value={str('internalReference')} />
              <Row label="Linked customer" value={str('customerName')} />
              <Row label="Assigned to" value={str('assignedAdminName')} />
              <Row label="Package description" value={str('description')} />
              <Row label="Category" value={str('packageCategory')} />
              <Row label="Packages" value={str('packageCount')} />
              <Row label="Weight" value={s.weightKg ? `${str('weightKg')} ${str('weightUnit') || 'kg'}` : ''} />
              <Row label="Dimensions" value={s.dimLength ? `${str('dimLength')} × ${str('dimWidth')} × ${str('dimHeight')} ${str('dimensionUnit') || 'cm'}` : ''} />
              <Row label="Declared value" value={s.shipmentValue ? `${str('shipmentValue')} ${str('currency')}` : ''} />
              <Row label="Special handling" value={str('specialHandling')} />
              <Row label="Delivery instructions" value={str('deliveryInstructions')} />
              <Row label="Pickup date" value={str('pickupDate')} />
              <Row label="Dispatch date" value={str('dispatchDate')} />
              <Row label="Estimated delivery" value={`${str('estimatedDelivery')} ${str('estimatedDeliveryWindow')}`.trim()} />
              <Row label="Actual delivery" value={`${str('actualDeliveryDate')} ${str('actualDeliveryTime')}`.trim()} />
              <Row label="Created" value={s.createdAt ? `${new Date(String(s.createdAt)).toLocaleString()}${str('createdByName') ? ` by ${str('createdByName')}` : ''}` : ''} />
              <Row label="Last updated" value={s.updatedAt ? new Date(String(s.updatedAt)).toLocaleString() : ''} />
            </div>
          </Card>

          <div className="grid sm:grid-cols-2 gap-5">
            <Card title="Sender">
              <div className="flex flex-col gap-3">
                <Row label="Name" value={str('senderName')} /><Row label="Company" value={str('senderCompany')} />
                <Row label="Email" value={str('senderEmail')} /><Row label="Phone" value={str('senderPhone')} />
                <Row label="Address" value={str('senderAddress')} />
                <Row label="Location" value={`${place('senderCity', 'senderState', 'senderPostalCode')}${str('senderCountry') ? ` · ${str('senderCountry')}` : ''}`} />
              </div>
            </Card>
            <Card title="Recipient">
              <div className="flex flex-col gap-3">
                <Row label="Name" value={str('recipientName')} /><Row label="Company" value={str('recipientCompany')} />
                <Row label="Email" value={str('recipientEmail')} /><Row label="Phone" value={str('recipientPhone')} />
                <Row label="Address" value={`${str('recipientAddress')} ${str('recipientUnit')}`.trim()} />
                <Row label="Location" value={`${place('recipientCity', 'recipientState', 'recipientPostalCode')}${str('recipientCountry') ? ` · ${str('recipientCountry')}` : ''}`} />
              </div>
            </Card>
          </div>

          {str('notes') && (
            <Card title="Internal notes (never shown publicly)"><p className="text-sm whitespace-pre-wrap">{str('notes')}</p></Card>
          )}

          {/* Tracking events */}
          <Card title="Tracking events" className="print-break">
            {can('events.write') && !form && (
              <button type="button" onClick={() => { setForm(blank()); setEditId(null); setFormError(''); }} className="no-print mb-4 inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-secondary text-secondary-foreground rounded-lg hover:opacity-90"><Plus size={14} />Add tracking event</button>
            )}
            {form && (
              <div className="no-print mb-6 border border-border rounded-lg p-4 bg-muted/40">
                <h3 className="text-sm font-semibold mb-3">{editId ? 'Edit event' : 'New event'}</h3>
                {formError && <p role="alert" className="text-sm text-destructive mb-3">{formError}</p>}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2"><label className="text-xs font-medium">Title *</label><input className={inp} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Departed sorting facility" /></div>
                  <div><label className="text-xs font-medium">Status *</label>{statusSelect(form.status, (v) => setForm({ ...form, status: v }), custom)}</div>
                  <div><label className="text-xs font-medium">Visibility</label>
                    <select className={inp} value={form.isPublic ? 'public' : 'private'} onChange={(e) => setForm({ ...form, isPublic: e.target.value === 'public', setAsCurrent: e.target.value === 'public' ? form.setAsCurrent : false })}>
                      <option value="public">Public (shown to customers)</option><option value="private">Private internal note</option>
                    </select></div>
                  <div className="sm:col-span-2"><label className="text-xs font-medium">Description *</label><textarea className={inp} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                  <div><label className="text-xs font-medium">Date *</label><input type="date" className={inp} value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></div>
                  <div><label className="text-xs font-medium">Time *</label><input type="time" className={inp} value={form.eventClock} onChange={(e) => setForm({ ...form, eventClock: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="text-xs font-medium">Time zone</label>
                    <select className={inp} value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })}>
                      {[...new Set([form.timeZone, ...COMMON_TIME_ZONES])].map((z) => <option key={z}>{z}</option>)}
                    </select></div>
                  <div><label className="text-xs font-medium">Facility</label><input className={inp} value={form.facility} onChange={(e) => setForm({ ...form, facility: e.target.value })} /></div>
                  <div><label className="text-xs font-medium">City</label><input className={inp} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                  <div><label className="text-xs font-medium">State / region</label><input className={inp} value={form.stateRegion} onChange={(e) => setForm({ ...form, stateRegion: e.target.value })} /></div>
                  <div><label className="text-xs font-medium">Country</label><input className={inp} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
                  {!editId && form.isPublic && (
                    <label className="sm:col-span-2 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={form.setAsCurrent} onChange={(e) => setForm({ ...form, setAsCurrent: e.target.checked })} />
                      <span>Also set this as the shipment&rsquo;s current status<span className="block text-xs text-muted-foreground">Otherwise the shipment&rsquo;s status is left unchanged.</span></span></label>
                  )}
                </div>
                <div className="flex gap-2 mt-4">
                  <button type="button" disabled={saving} onClick={() => void saveEvent()} className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-secondary text-secondary-foreground rounded-lg disabled:opacity-60">{saving && <Loader2 size={14} className="animate-spin" />}Save event</button>
                  <button type="button" onClick={() => { setForm(null); setEditId(null); }} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">Cancel</button>
                </div>
              </div>
            )}

            {events.length === 0 ? <p className="text-sm text-muted-foreground">No tracking events yet.</p> : (
              <ol className="flex flex-col gap-3">
                {events.map((ev) => (
                  <li key={ev.id} className="border border-border rounded-lg p-3">
                    <div className="flex flex-wrap items-start gap-2 justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{ev.title ?? getStatusConfig(ev.status).label}</p>
                        <p className="text-xs text-muted-foreground">{ev.eventDate ? `${ev.eventDate} ${ev.eventClock ?? ''} ${ev.timeZone ?? ''}` : new Date(ev.eventTime).toLocaleString()}{ev.createdByName ? ` · by ${ev.createdByName}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={ev.status === 'update' || ev.status === 'internal_note' ? 'registered' : ev.status} size="xs" />
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${ev.isPublic ? 'bg-success/10 text-success' : 'bg-warning/15 text-warning'}`}>{ev.isPublic ? <Eye size={11} /> : <EyeOff size={11} />}{ev.isPublic ? 'Public' : 'Internal'}</span>
                        {can('events.write') && (
                          <span className="no-print flex gap-1">
                            <button type="button" aria-label="Edit event" onClick={() => { setEditId(ev.id); setFormError(''); setForm({ title: ev.title ?? '', status: ev.status, description: ev.description, facility: ev.facility ?? '', city: ev.city ?? '', stateRegion: ev.stateRegion ?? '', country: ev.country ?? '', eventDate: ev.eventDate ?? ev.eventTime.slice(0, 10), eventClock: ev.eventClock ?? ev.eventTime.slice(11, 16), timeZone: ev.timeZone ?? tz, isPublic: Boolean(ev.isPublic), setAsCurrent: false }); }} className="p-1.5 rounded hover:bg-muted"><Edit size={14} /></button>
                            <button type="button" aria-label="Delete event" onClick={() => void deleteEvent(ev)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 size={14} /></button>
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-sm mt-2 whitespace-pre-wrap">{ev.description}</p>
                    {(ev.facility || ev.city || ev.country || ev.location) && <p className="text-xs text-muted-foreground mt-1">{[ev.facility, ev.city, ev.stateRegion, ev.country].filter(Boolean).join(', ') || ev.location}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5 no-print">
          {can('events.write') && !isDraft && (
            <Card title="Update current status">
              {statusSelect(newStatus, setNewStatus, custom, 'status-select')}
              <label htmlFor="status-additional-message" className="block text-xs font-semibold text-foreground mt-3 mb-1">Custom note for this shipment (optional)</label>
              <textarea id="status-additional-message" rows={3} maxLength={5000} value={statusMessage} onChange={(e) => setStatusMessage(e.target.value)} placeholder="Write a one-time update in addition to the preset status message…" className={inp} />
              <button type="button" disabled={saving || (newStatus === s.status && !statusMessage.trim())} onClick={() => void act(async () => { await apiJson(`/api/admin/shipments/${ref}/status`, { method: 'PATCH', json: { status: newStatus, additionalMessage: statusMessage } }); setStatusMessage(''); }, 'Status updated.')} className="mt-3 w-full px-3 py-2 text-sm bg-secondary text-secondary-foreground rounded-lg disabled:opacity-50">Update status</button>
              <p className="text-xs text-muted-foreground mt-2">This custom note is separate from the preset status message. It is added to the public tracking history and appended to the automatic status email when enabled.</p>
            </Card>
          )}
          <Card title="Share & links">
            <p className="text-xs text-muted-foreground">Public tracking link</p>
            <p className="font-mono text-xs break-all mb-3">{trackingUrl}</p>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => void copy('link', trackingUrl)} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted">{copied === 'link' ? <Check size={14} /> : <Copy size={14} />}{copied === 'link' ? 'Copied!' : 'Copy tracking link'}</button>
              <button type="button" onClick={() => void copy('ref', ref ?? '')} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted">{copied === 'ref' ? <Check size={14} /> : <Copy size={14} />}{copied === 'ref' ? 'Copied!' : 'Copy reference'}</button>
              {str('courierTrackingNumber') && <button type="button" onClick={() => void copy('num', str('courierTrackingNumber'))} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted">{copied === 'num' ? <Check size={14} /> : <Copy size={14} />}{copied === 'num' ? 'Copied!' : 'Copy courier number'}</button>}
              <a href={mailto} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Mail size={14} />Share by email</a>
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Send size={14} />Share on WhatsApp</a>
              {can('shipments.write') && (
                <>
                  <button type="button" onClick={() => { if (window.confirm('Create a new shareable link? The previous secret link will stop working. The TRANSVORA reference will still work in search.')) void act(() => apiJson(`/api/admin/shipments/${ref}/regenerate-link`, { method: 'POST' }), 'New link generated.'); }} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><RefreshCw size={14} />Regenerate link</button>
                  <button type="button" onClick={() => void act(() => apiJson(`/api/admin/shipments/${ref}`, { method: 'PUT', json: { publicTrackingEnabled: Number(s.publicTrackingEnabled) === 1 ? 0 : 1 } }), 'Public visibility updated.')} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted">{Number(s.publicTrackingEnabled) === 1 ? <EyeOff size={14} /> : <Eye size={14} />}{Number(s.publicTrackingEnabled) === 1 ? 'Hide from public tracking' : 'Enable public tracking'}</button>
                </>
              )}
              {can('notifications.send') && <Link to={`/admin/notifications?ref=${ref}`} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Mail size={14} />Send notification</Link>}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function AdminShipmentDetailPage() {
  const { ref } = useParams<{ ref: string }>();
  return (
    <ProtectedRoute>
      <AdminLayout title="Shipment" breadcrumb={[{ label: 'Shipments', href: '/admin/shipments' }, { label: ref ?? '' }]}>
        <Content />
      </AdminLayout>
    </ProtectedRoute>
  );
}
