import { useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useParams, useSearchParams, Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy, Printer, ExternalLink, AlertTriangle, ArrowDownUp, MapPin, Package, Truck, CheckCircle2 } from 'lucide-react';
import { track_result } from 'virtual:content';
import { CourierMark } from '@/components/CourierMark';
import { getStatusConfig, CARRIER_PROGRESS_STEPS } from '@/lib/shipment-status';

interface Place { city: string | null; state: string | null; country: string | null }
interface PublicEvent {
  id: number; sequence: number; title: string; status: string; statusLabel: string; statusKind: string; description: string;
  facility: string | null; city: string | null; stateRegion: string | null; country: string | null; location: string | null;
  eventTime: string; eventDate: string | null; eventClock: string | null; timeZone: string | null;
}
interface TrackResult {
  shipment: {
    transvRef: string; originalTrackingNumber: string | null; status: string; statusLabel: string; statusDescription: string; statusKind: string; step: number;
    serviceName: string | null; description: string | null; estimatedDelivery: string | null; estimatedDeliveryWindow: string | null; shipmentDate: string | null;
    origin: Place; destination: Place; recipientName: string | null; createdAt: string; updatedAt: string; trackingUrl: string;
    delivery: { date: string | null; time: string | null; location: string | null; receivedBy: string | null } | null;
  };
  courier: { id: number; name: string; code: string; logo: string | null; website: string | null } | null;
  events: PublicEvent[];
  timelineOrder: 'newest_first' | 'oldest_first';
  notice: string;
  ambiguous?: boolean;
  options?: { courierId: number | null; courierName: string; courierLogo: string | null; courierWebsite?: string | null }[];
}

const place = (p: Place) => [p.city, p.state, p.country].filter(Boolean).join(', ') || '—';
function fmtDate(d: string | null): string {
  if (!d) return '—';
  const dt = new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00` : d);
  return Number.isNaN(dt.getTime()) ? d : dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
function fmtEventTime(e: PublicEvent): string {
  if (e.eventDate) return `${fmtDate(e.eventDate)}${e.eventClock ? `, ${e.eventClock}` : ''}${e.timeZone ? ` (${e.timeZone})` : ''}`;
  return new Date(e.eventTime).toLocaleString();
}

async function fetchTrack(ref: string, carrier: string | null): Promise<TrackResult> {
  const res = await fetch(`/api/track?ref=${encodeURIComponent(ref)}${carrier ? `&carrier=${encodeURIComponent(carrier)}` : ''}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((data as { error?: string }).error ?? 'Not found'), { status: res.status });
  return data as TrackResult;
}

export default function TrackResultPage() {
  const { ref = '' } = useParams<{ ref: string }>();
  const [sp] = useSearchParams();
  const carrier = sp.get('carrier');
  const [copied, setCopied] = useState('');
  const [order, setOrder] = useState<'newest_first' | 'oldest_first' | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['track', ref, carrier],
    queryFn: () => fetchTrack(ref, carrier),
    retry: false,
  });

  async function copy(label: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(''), 1800); } catch { /* clipboard unavailable */ }
  }

  const back = (
    <Link to="/track" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 no-print">
      <ArrowLeft size={15} /><span>{track_result.trackAnotherLabel}</span>
    </Link>
  );

  if (isLoading) {
    return <main className="min-h-screen bg-muted pt-24 pb-20"><div className="max-w-3xl mx-auto px-4"><div className="h-64 bg-background rounded-lg border border-border animate-pulse" aria-busy="true" aria-label="Loading tracking details" /></div></main>;
  }

  if (error || !data || data.ambiguous) {
    const msg = (error as (Error & { status?: number }) | null)?.message;
    return (
      <>
        <Helmet><title>Shipment not found — TRANSVORA</title><meta name="robots" content="noindex" /></Helmet>
        <main className="min-h-screen bg-muted pt-24 pb-20">
          <div className="max-w-xl mx-auto px-4 text-center">
            {back}
            <div className="bg-background border border-border rounded-lg p-8">
              <AlertTriangle className="mx-auto text-muted-foreground mb-3" />
              <h1 className="text-xl font-bold text-foreground mb-2">{track_result.notFoundHeading}</h1>
              <p className="text-muted-foreground text-sm mb-6">{data?.ambiguous ? 'That number matches more than one carrier. Which one is yours?' : (msg ?? track_result.notFoundText)}</p>
              {data?.ambiguous && data.options && (
                <div className="flex flex-col gap-2 mb-6">
                  {data.options.map((o) => (
                    <Link key={String(o.courierId)} to={`/track/${encodeURIComponent(ref)}?carrier=${o.courierId ?? ''}`} className="flex items-center gap-3 px-3 py-2 border border-border rounded-lg hover:bg-muted text-sm text-left">
                      <CourierMark name={o.courierName} logo={o.courierLogo} website={o.courierWebsite} size="sm" />{o.courierName}
                    </Link>
                  ))}
                </div>
              )}
              <Link to="/track" className="inline-block px-5 py-2.5 bg-secondary text-secondary-foreground text-sm font-semibold rounded">{track_result.trackAnotherLabel}</Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  const { shipment: s, courier, events } = data;
  const cfg = getStatusConfig(s.status);
  const effectiveOrder = order ?? data.timelineOrder;
  const sorted = [...events].sort((a, b) => (effectiveOrder === 'newest_first' ? b.sequence - a.sequence : a.sequence - b.sequence));
  const isException = s.statusKind === 'exception';
  const isDelivered = s.status === 'delivered';
  const stepIdx = Math.min(Math.max(s.step, 0), CARRIER_PROGRESS_STEPS.length - 1);
  const badge = isDelivered ? 'bg-success/15 text-success' : isException ? 'bg-destructive/15 text-destructive' : cfg.color;
  const shareUrl = s.trackingUrl;

  return (
    <>
      <Helmet>
        <title>{`${s.transvRef} — ${s.statusLabel} | TRANSVORA`}</title>
        <meta name="description" content={`Tracking details for shipment ${s.transvRef}.`} />
        <meta name="robots" content="noindex" />
      </Helmet>
      <main className="min-h-screen bg-muted pt-24 pb-20 print:pt-0 print:bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {back}

          {/* Header */}
          <section className="bg-background border border-border rounded-lg p-6 mb-5 print-break">
            <div className="print-only mb-4"><strong>TRANSVORA</strong> — Tracking details (printed {new Date().toLocaleString()})</div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-secondary tracking-widest uppercase mb-1">Shipment Tracking</p>
                <p className="text-xs text-muted-foreground">TRANSVORA reference</p>
                <h1 className="text-2xl font-bold font-mono text-foreground">{s.transvRef}</h1>
                {s.originalTrackingNumber && <p className="text-sm text-muted-foreground mt-1">Courier tracking number: <span className="font-mono text-foreground">{s.originalTrackingNumber}</span></p>}
              </div>
              {courier && (
                <div className="flex items-center gap-3">
                  <CourierMark name={courier.name} logo={courier.logo} website={courier.website} size="lg" />
                  <div className="text-sm"><p className="font-semibold text-foreground">{courier.name}</p>{s.serviceName && <p className="text-muted-foreground">{s.serviceName}</p>}</div>
                </div>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${badge}`}>
                {isDelivered ? <CheckCircle2 size={15} /> : isException ? <AlertTriangle size={15} /> : <Truck size={15} />}{s.statusLabel}
              </span>
              <span className="text-xs text-muted-foreground">Last updated {new Date(s.updatedAt).toLocaleString()}</span>
            </div>
            {s.statusDescription && <p className="text-sm text-muted-foreground mt-2">{s.statusDescription}</p>}

            {/* Progress */}
            {!isException && s.status !== 'cancelled' && s.status !== 'returned' && (
              <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Shipment progress">
                {CARRIER_PROGRESS_STEPS.map((label, i) => {
                  const done = i <= stepIdx;
                  return (
                    <li key={label} className="text-center" aria-current={i === stepIdx ? 'step' : undefined}>
                      <div className={`h-1.5 rounded-full ${done ? 'bg-secondary' : 'bg-border'}`} />
                      <p className={`mt-2 text-[11px] sm:text-xs ${done ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>{label}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            {isException && (
              <div role="alert" className="mt-5 flex items-start gap-2 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /><span>This shipment needs attention: {s.statusLabel}. See the latest update below.</span>
              </div>
            )}
          </section>

          {/* Delivery confirmation */}
          {isDelivered && s.delivery && (
            <section className="bg-success/10 border border-success/20 rounded-lg p-5 mb-5 print-break">
              <h2 className="font-semibold text-success mb-2 flex items-center gap-2"><CheckCircle2 size={17} />Delivered</h2>
              <dl className="grid sm:grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">Delivery date</dt><dd className="font-medium">{fmtDate(s.delivery.date)}{s.delivery.time ? `, ${s.delivery.time}` : ''}</dd></div>
                {s.delivery.location && <div><dt className="text-muted-foreground">Delivery location</dt><dd className="font-medium">{s.delivery.location}</dd></div>}
                {s.delivery.receivedBy && <div><dt className="text-muted-foreground">Received by</dt><dd className="font-medium">{s.delivery.receivedBy}</dd></div>}
              </dl>
            </section>
          )}

          {/* Summary */}
          <section className="bg-background border border-border rounded-lg p-6 mb-5 print-break">
            <h2 className="text-sm font-semibold text-foreground mb-4">Shipment summary</h2>
            <dl className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground flex items-center gap-1"><MapPin size={13} />Origin</dt><dd className="font-medium">{place(s.origin)}</dd></div>
              <div><dt className="text-muted-foreground flex items-center gap-1"><MapPin size={13} />Destination</dt><dd className="font-medium">{place(s.destination)}</dd></div>
              <div><dt className="text-muted-foreground">Shipment date</dt><dd className="font-medium">{fmtDate(s.shipmentDate)}</dd></div>
              <div><dt className="text-muted-foreground">Estimated delivery</dt><dd className="font-medium">{fmtDate(s.estimatedDelivery)}{s.estimatedDeliveryWindow ? ` · ${s.estimatedDeliveryWindow}` : ''}</dd></div>
              {s.recipientName && <div><dt className="text-muted-foreground">Recipient</dt><dd className="font-medium">{s.recipientName}</dd></div>}
              {s.description && <div className="sm:col-span-2"><dt className="text-muted-foreground flex items-center gap-1"><Package size={13} />Package</dt><dd className="font-medium">{s.description}</dd></div>}
            </dl>
          </section>

          {/* Timeline */}
          <section className="bg-background border border-border rounded-lg p-6 mb-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">Tracking history</h2>
              {events.length > 1 && (
                <button type="button" onClick={() => setOrder(effectiveOrder === 'newest_first' ? 'oldest_first' : 'newest_first')} className="no-print inline-flex items-center gap-1.5 text-xs text-secondary hover:underline">
                  <ArrowDownUp size={13} />{effectiveOrder === 'newest_first' ? 'Newest first' : 'Oldest first'}
                </button>
              )}
            </div>
            {sorted.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tracking updates have been recorded yet. Check back soon.</p>
            ) : (
              <ol className="relative border-l border-border ml-2">
                {sorted.map((e) => {
                  const isNewest = e.sequence === events.length;
                  const loc = [e.facility, e.city, e.stateRegion, e.country].filter(Boolean).join(', ') || e.location;
                  return (
                    <li key={e.id} className="ml-5 pb-6 last:pb-0 print-break">
                      <span className={`absolute -left-[7px] w-3.5 h-3.5 rounded-full border-2 border-background ${isNewest ? 'bg-secondary ring-4 ring-secondary/20' : 'bg-muted-foreground/50'}`} aria-hidden="true" />
                      <p className={`text-sm font-semibold ${isNewest ? 'text-secondary' : 'text-foreground'}`}>{e.title}{isNewest && <span className="ml-2 text-[10px] uppercase tracking-wide bg-secondary/10 text-secondary px-1.5 py-0.5 rounded">Latest</span>}</p>
                      <p className="text-xs text-muted-foreground">{fmtEventTime(e)}</p>
                      <p className="text-sm text-foreground mt-1 whitespace-pre-wrap">{e.description}</p>
                      {loc && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin size={11} />{loc}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 mb-6 no-print">
            <button type="button" onClick={() => void copy('link', shareUrl)} className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-border bg-background rounded-lg hover:bg-muted">{copied === 'link' ? <Check size={14} /> : <Copy size={14} />}{copied === 'link' ? track_result.copiedLabel : 'Copy tracking link'}</button>
            <button type="button" onClick={() => void copy('ref', s.transvRef)} className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-border bg-background rounded-lg hover:bg-muted">{copied === 'ref' ? <Check size={14} /> : <Copy size={14} />}{copied === 'ref' ? track_result.copiedLabel : 'Copy TRANSVORA reference'}</button>
            {s.originalTrackingNumber && <button type="button" onClick={() => void copy('num', s.originalTrackingNumber ?? '')} className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-border bg-background rounded-lg hover:bg-muted">{copied === 'num' ? <Check size={14} /> : <Copy size={14} />}{copied === 'num' ? track_result.copiedLabel : 'Copy tracking number'}</button>}
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-border bg-background rounded-lg hover:bg-muted"><Printer size={14} />Print tracking details</button>
            {courier?.website && <a href={courier.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-border bg-background rounded-lg hover:bg-muted"><ExternalLink size={14} />{courier.name} website</a>}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed text-center max-w-xl mx-auto">{data.notice}</p>
        </div>
      </main>
    </>
  );
}
