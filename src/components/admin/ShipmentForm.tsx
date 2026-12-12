import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Loader2, Copy, Check, ExternalLink, Plus, AlertCircle } from 'lucide-react';
import { apiJson, copyText, useAdminMe } from '@/lib/admin-api';
import { SELECTABLE_STATUSES, STATUS_CATEGORIES, getStatusConfig, STATUS_CONFIG } from '@/lib/shipment-status';
import { COUNTRIES } from '@/lib/countries';
import CourierSelect, { type CourierOption } from '@/components/admin/CourierSelect';

type Vals = Record<string, string>;

const TEXT_FIELDS = [
  'courierId', 'courierTrackingNumber', 'customerId', 'assignedAdminId', 'shipmentType', 'courierService', 'serviceType', 'priority', 'internalReference', 'status',
  'senderName', 'senderCompany', 'senderEmail', 'senderPhone', 'senderAddress', 'senderCity', 'senderState', 'senderPostalCode', 'senderCountry',
  'recipientName', 'recipientCompany', 'recipientEmail', 'recipientPhone', 'recipientAddress', 'recipientUnit', 'recipientCity', 'recipientState', 'recipientPostalCode', 'recipientCountry',
  'description', 'packageCategory', 'packageCount', 'weightKg', 'weightUnit', 'dimLength', 'dimWidth', 'dimHeight', 'dimensionUnit', 'shipmentValue', 'currency', 'specialHandling', 'deliveryInstructions',
  'pickupDate', 'dispatchDate', 'estimatedDelivery', 'estimatedDeliveryWindow', 'notes',
] as const;

const DEFAULTS: Vals = { ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, ''])), weightUnit: 'kg', dimensionUnit: 'cm', status: 'registered' };
const DEFAULT_FLAGS = { publicTrackingEnabled: true, customerInfoVisible: false, showPackageDescription: true };
const SHIPMENT_TYPES = ['Parcel', 'Document', 'Freight / Cargo', 'Pallet', 'Express', 'Other'];
const PRIORITIES = ['Standard', 'Express', 'Priority', 'Urgent'];
const PACKAGE_CATEGORIES = ['Documents', 'Electronics', 'Clothing & Apparel', 'Household Goods', 'Machinery & Parts', 'Medical Supplies', 'Food (non-perishable)', 'Other'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN', 'CAD', 'AUD', 'AED', 'ZAR', 'INR', 'CNY', 'JPY'];

const input = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-ring';

function Field({ label, required, children, hint, span }: { label: string; required?: boolean; children: ReactNode; hint?: string; span?: boolean }) {
  return (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label className="block text-sm font-medium text-foreground mb-1.5">
        {label}{required && <span className="text-destructive"> *</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="bg-card border border-border rounded-xl p-5">
      <legend className="px-2 text-sm font-semibold text-foreground">{title}</legend>
      <div className="grid sm:grid-cols-2 gap-4 mt-1">{children}</div>
    </fieldset>
  );
}

interface Props {
  transvRef?: string;
  initialData?: Partial<Vals> & Partial<typeof DEFAULT_FLAGS>;
  onSuccess?: (ref: string) => void;
}

export default function ShipmentForm({ transvRef, initialData, onSuccess }: Props) {
  const isEdit = Boolean(transvRef);
  const { can } = useAdminMe();
  const [v, setV] = useState<Vals>(() => {
    const merged: Vals = { ...DEFAULTS };
    for (const k of TEXT_FIELDS) { const x = (initialData as Vals | undefined)?.[k]; if (x !== undefined && x !== '') merged[k] = String(x); }
    return merged;
  });
  const [flags, setFlags] = useState({ ...DEFAULT_FLAGS, ...(initialData ? {
    publicTrackingEnabled: initialData.publicTrackingEnabled ?? true,
    customerInfoVisible: initialData.customerInfoVisible ?? false,
    showPackageDescription: initialData.showPackageDescription ?? true,
  } : {}) });
  const [couriers, setCouriers] = useState<CourierOption[]>([]);
  const [customers, setCustomers] = useState<{ id: number; fullName: string; email: string | null; phone: string | null; companyName: string | null; addressLine1: string | null; city: string | null; stateRegion: string | null; postalCode: string | null; country: string | null }[]>([]);
  const [admins, setAdmins] = useState<{ id: string; name: string }[]>([]);
  const [customStatuses, setCustomStatuses] = useState<{ key: string; label: string }[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ ref: string; url: string; trackingNo: string; draft: boolean } | null>(null);
  const [copied, setCopied] = useState('');
  const isDraft = v.status === 'draft';

  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));

  useEffect(() => {
    apiJson<{ couriers: (CourierOption & { isActive: number })[] }>('/api/admin/couriers')
      .then((d) => setCouriers(d.couriers.filter((c) => c.isActive || String(c.id) === v.courierId)))
      .catch(() => setErrors(['Could not load couriers.']));
    apiJson<{ statuses: { key: string; label: string; isActive: number }[] }>('/api/admin/statuses').then((d) => setCustomStatuses(d.statuses.filter((s) => s.isActive))).catch(() => undefined);
    if (can('customers.read')) apiJson<{ customers: typeof customers }>('/api/admin/customers?limit=100').then((d) => setCustomers(d.customers)).catch(() => undefined);
    apiJson<{ admins: { id: string; name: string }[] }>('/api/admin/admins').then((d) => setAdmins(d.admins)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  function applyCustomer(id: string) {
    set('customerId', id);
    const c = customers.find((x) => String(x.id) === id);
    if (!c) return;
    setV((p) => ({
      ...p, customerId: id,
      recipientName: p.recipientName || c.fullName, recipientCompany: p.recipientCompany || (c.companyName ?? ''),
      recipientEmail: p.recipientEmail || (c.email ?? ''), recipientPhone: p.recipientPhone || (c.phone ?? ''),
      recipientAddress: p.recipientAddress || (c.addressLine1 ?? ''), recipientCity: p.recipientCity || (c.city ?? ''),
      recipientState: p.recipientState || (c.stateRegion ?? ''), recipientPostalCode: p.recipientPostalCode || (c.postalCode ?? ''),
      recipientCountry: p.recipientCountry || (c.country ?? ''),
    }));
  }

  async function submit(asDraft: boolean, confirmCourier = false) {
    setErrors([]);
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { ...v, ...flags };
      for (const k of Object.keys(payload)) if (payload[k] === '') payload[k] = null;
      // `status` for create: draft or whatever was chosen
      if (asDraft) { payload.status = 'draft'; payload.saveAsDraft = true; }
      else if (!payload.status || payload.status === 'draft') payload.status = isEdit && v.status === 'draft' ? 'registered' : (payload.status ?? 'registered');
      if (isEdit) {
        if (!asDraft && initialData?.status === 'draft') payload.publish = true;
        if (confirmCourier) payload.confirmCourierChange = true;
        await apiJson(`/api/admin/shipments/${transvRef}`, { method: 'PUT', json: payload });
        onSuccess?.(transvRef as string);
      } else {
        const r = await apiJson<{ transvRef: string; trackingUrl: string; isDraft: boolean }>('/api/admin/shipments', { method: 'POST', json: payload });
        setCreated({ ref: r.transvRef, url: r.trackingUrl, trackingNo: v.courierTrackingNumber, draft: r.isDraft });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      const err = e as Error & { needsConfirmation?: string };
      if (err.needsConfirmation === 'courier') {
        if (window.confirm('Change the courier for this shipment? Existing tracking history will be preserved.')) { await submit(asDraft, true); return; }
      } else {
        setErrors([err.message]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function copy(label: string, text: string) {
    if (await copyText(text)) { setCopied(label); setTimeout(() => setCopied(''), 1800); }
  }

  if (created) {
    return (
      <div className="bg-card border border-border rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-1">
          <span className="w-9 h-9 rounded-full bg-success/15 text-success flex items-center justify-center"><Check size={18} /></span>
          <h2 className="text-xl font-bold text-foreground">{created.draft ? 'Draft saved' : 'Shipment created'}</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-6">{created.draft ? 'This draft is not visible on the public tracking page until you publish it.' : 'The shipment is registered and its tracking page is live.'}</p>
        <dl className="grid sm:grid-cols-2 gap-4 text-sm mb-6">
          <div><dt className="text-muted-foreground">TRANSVORA reference</dt><dd className="font-mono font-semibold text-lg">{created.ref}</dd></div>
          {created.trackingNo && <div><dt className="text-muted-foreground">Original courier tracking number</dt><dd className="font-mono font-semibold text-lg break-all">{created.trackingNo}</dd></div>}
          <div className="sm:col-span-2"><dt className="text-muted-foreground">Public tracking link</dt><dd className="font-mono break-all">{created.url}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => copy('ref', created.ref)} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Copy size={14} />{copied === 'ref' ? 'Copied!' : 'Copy reference'}</button>
          {created.trackingNo && <button type="button" onClick={() => copy('num', created.trackingNo)} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Copy size={14} />{copied === 'num' ? 'Copied!' : 'Copy tracking number'}</button>}
          <button type="button" onClick={() => copy('link', created.url)} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><Copy size={14} />{copied === 'link' ? 'Copied!' : 'Copy tracking link'}</button>
          {!created.draft && <a href={`/track/${created.ref}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted"><ExternalLink size={14} />View tracking page</a>}
          <Link to={`/admin/shipments/${created.ref}`} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-secondary text-secondary-foreground rounded-lg hover:opacity-90"><Plus size={14} />Add tracking event</Link>
          <button type="button" onClick={() => { setCreated(null); setV({ ...DEFAULTS }); setFlags({ ...DEFAULT_FLAGS }); }} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-muted">Create another</button>
        </div>
      </div>
    );
  }

  const countryList = <datalist id="country-list">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>;
  const txt = (k: string, extra: Record<string, string> = {}) => (
    <input className={input} value={v[k]} onChange={(e) => set(k, e.target.value)} {...extra} />
  );
  const sel = (k: string, opts: string[], placeholder = 'Select…') => (
    <select className={input} value={v[k]} onChange={(e) => set(k, e.target.value)}>
      <option value="">{placeholder}</option>
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
  const flag = (k: keyof typeof DEFAULT_FLAGS, label: string, hint: string) => (
    <label className="sm:col-span-2 flex items-start gap-3 text-sm cursor-pointer">
      <input type="checkbox" className="mt-1 rounded border-input" checked={flags[k]} onChange={(e) => setFlags((p) => ({ ...p, [k]: e.target.checked }))} />
      <span><span className="font-medium text-foreground">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
    </label>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(false); }} className="flex flex-col gap-5" noValidate>
      {countryList}
      {errors.length > 0 && (
        <div role="alert" className="flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <ul className="list-disc pl-4">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <Section title="Shipment identification">
        <Field label="TRANSVORA reference"><input className={`${input} bg-muted`} value={transvRef ?? 'Generated automatically on save'} readOnly /></Field>
        <Field label="Creation date"><input className={`${input} bg-muted`} value={today} readOnly /></Field>
        <Field label="Courier company" required><CourierSelect couriers={couriers} value={v.courierId} onChange={(id) => set('courierId', id)} /></Field>
        <Field label="Original courier tracking number" required hint="Must be unique for the selected courier.">{txt('courierTrackingNumber', { autoComplete: 'off' })}</Field>
        <Field label="Courier service">{txt('courierService', { placeholder: 'e.g. International Priority' })}</Field>
        <Field label="Shipment type">{sel('shipmentType', SHIPMENT_TYPES)}</Field>
        <Field label="Service type">{txt('serviceType', { placeholder: 'e.g. Express, Economy' })}</Field>
        <Field label="Priority">{sel('priority', PRIORITIES)}</Field>
        <Field label="Internal reference">{txt('internalReference', { placeholder: 'Your own order / job number' })}</Field>
        {can('customers.read') && (
          <Field label="Linked customer">
            <select className={input} value={v.customerId} onChange={(e) => applyCustomer(e.target.value)}>
              <option value="">None</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
            </select>
          </Field>
        )}
      </Section>

      <Section title="Sender">
        <Field label="Full name" required>{txt('senderName')}</Field>
        <Field label="Company">{txt('senderCompany')}</Field>
        <Field label="Email">{txt('senderEmail', { type: 'email' })}</Field>
        <Field label="Phone">{txt('senderPhone', { type: 'tel' })}</Field>
        <Field label="Address" span>{txt('senderAddress')}</Field>
        <Field label="City" required>{txt('senderCity')}</Field>
        <Field label="State / region">{txt('senderState')}</Field>
        <Field label="Postal code">{txt('senderPostalCode')}</Field>
        <Field label="Country" required>{txt('senderCountry', { list: 'country-list' })}</Field>
      </Section>

      <Section title="Recipient">
        <Field label="Full name" required>{txt('recipientName')}</Field>
        <Field label="Company">{txt('recipientCompany')}</Field>
        <Field label="Email">{txt('recipientEmail', { type: 'email' })}</Field>
        <Field label="Phone">{txt('recipientPhone', { type: 'tel' })}</Field>
        <Field label="Address" span>{txt('recipientAddress')}</Field>
        <Field label="Apartment / suite / unit">{txt('recipientUnit')}</Field>
        <Field label="City" required>{txt('recipientCity')}</Field>
        <Field label="State / region">{txt('recipientState')}</Field>
        <Field label="Postal code">{txt('recipientPostalCode')}</Field>
        <Field label="Country" required>{txt('recipientCountry', { list: 'country-list' })}</Field>
      </Section>

      <Section title="Package">
        <Field label="Package description" required span>{txt('description', { maxLength: '500' })}</Field>
        <Field label="Category">{sel('packageCategory', PACKAGE_CATEGORIES)}</Field>
        <Field label="Number of packages">{txt('packageCount', { type: 'number', min: '1' })}</Field>
        <Field label="Weight"><div className="flex gap-2">{txt('weightKg', { type: 'number', step: '0.01', min: '0' })}<select className={`${input} w-24`} value={v.weightUnit} onChange={(e) => set('weightUnit', e.target.value)}>{['kg', 'lb', 'g', 'oz'].map((u) => <option key={u}>{u}</option>)}</select></div></Field>
        <Field label="Dimensions (L × W × H)">
          <div className="flex gap-2">
            {(['dimLength', 'dimWidth', 'dimHeight'] as const).map((k) => <input key={k} className={input} type="number" min="0" step="0.1" placeholder={k === 'dimLength' ? 'L' : k === 'dimWidth' ? 'W' : 'H'} aria-label={k} value={v[k]} onChange={(e) => set(k, e.target.value)} />)}
            <select className={`${input} w-24`} value={v.dimensionUnit} onChange={(e) => set('dimensionUnit', e.target.value)}>{['cm', 'in', 'm'].map((u) => <option key={u}>{u}</option>)}</select>
          </div>
        </Field>
        <Field label="Declared value"><div className="flex gap-2">{txt('shipmentValue', { type: 'number', min: '0', step: '0.01' })}<select className={`${input} w-28`} value={v.currency} onChange={(e) => set('currency', e.target.value)}><option value="">—</option>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div></Field>
        <Field label="Special handling instructions" span><textarea className={input} rows={2} value={v.specialHandling} onChange={(e) => set('specialHandling', e.target.value)} /></Field>
        <Field label="Delivery instructions" span><textarea className={input} rows={2} value={v.deliveryInstructions} onChange={(e) => set('deliveryInstructions', e.target.value)} /></Field>
      </Section>

      <Section title="Dates">
        <Field label="Pickup date">{txt('pickupDate', { type: 'date' })}</Field>
        <Field label="Dispatch date">{txt('dispatchDate', { type: 'date' })}</Field>
        <Field label="Estimated delivery date">{txt('estimatedDelivery', { type: 'date', min: v.pickupDate || undefined as unknown as string })}</Field>
        <Field label="Estimated delivery window">{txt('estimatedDeliveryWindow', { placeholder: 'e.g. 09:00 – 17:00' })}</Field>
      </Section>

      <Section title="Status, visibility & notes">
        <Field label="Current status" required hint={isDraft ? 'Drafts are never shown publicly.' : undefined}>
          <select className={input} value={v.status || 'registered'} onChange={(e) => set('status', e.target.value)}>
            <option value="draft">Draft</option>
            {STATUS_CATEGORIES.map((cat) => {
              const keys = SELECTABLE_STATUSES.filter((s) => STATUS_CONFIG[s]?.category === cat);
              return keys.length ? <optgroup key={cat} label={cat}>{keys.map((s) => <option key={s} value={s}>{getStatusConfig(s).label}</option>)}</optgroup> : null;
            })}
            {customStatuses.length > 0 && <optgroup label="Custom">{customStatuses.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</optgroup>}
          </select>
        </Field>
        {can('shipments.write') && admins.length > 0 && (
          <Field label="Assigned to" hint="Tracking Operators only see shipments assigned to them.">
            <select className={input} value={v.assignedAdminId} onChange={(e) => set('assignedAdminId', e.target.value)}>
              <option value="">Unassigned</option>
              {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
        )}
        {flag('publicTrackingEnabled', 'Public tracking enabled', 'When off, the shipment cannot be found on the public tracking page.')}
        {flag('showPackageDescription', 'Show package description publicly', 'Turn off to hide the description on the public tracking page.')}
        {flag('customerInfoVisible', 'Show limited recipient information publicly', 'Shows a masked recipient name only. Never shows contact details or addresses.')}
        <Field label="Internal notes (never shown publicly)" span><textarea className={input} rows={3} value={v.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
      </Section>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 disabled:opacity-60">
          {busy && <Loader2 size={15} className="animate-spin" />}{isEdit ? (initialData?.status === 'draft' ? 'Save & publish' : 'Save changes') : 'Create shipment'}
        </button>
        {(!isEdit || initialData?.status === 'draft') && (
          <button type="button" disabled={busy} onClick={() => void submit(true)} className="px-5 py-2.5 text-sm font-medium border border-border rounded-lg hover:bg-muted disabled:opacity-60">Save as draft</button>
        )}
        {!isEdit && <button type="button" onClick={() => { setV({ ...DEFAULTS }); setFlags({ ...DEFAULT_FLAGS }); setErrors([]); }} className="px-5 py-2.5 text-sm font-medium border border-border rounded-lg hover:bg-muted">Reset form</button>}
        <Link to={isEdit ? `/admin/shipments/${transvRef}` : '/admin/shipments'} className="px-5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground">Cancel</Link>
      </div>
    </form>
  );
}
