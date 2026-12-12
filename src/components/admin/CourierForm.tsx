import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { AlertCircle, Loader2 } from 'lucide-react';

interface CourierFormData {
  name: string;
  code: string;
  website: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  notes: string;
  description: string;
}

const EMPTY: CourierFormData = {
  name: '', code: '', website: '', logoUrl: '',
  contactEmail: '', contactPhone: '', notes: '', description: '',
};

interface CourierFormProps {
  initialData?: Partial<CourierFormData>;
  courierId?: number;
  onSuccess?: (id: number) => void;
}

export default function CourierForm({ initialData, courierId, onSuccess }: CourierFormProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<CourierFormData>({ ...EMPTY, ...initialData });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: keyof CourierFormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const url = courierId ? `/api/admin/couriers/${courierId}` : '/api/admin/couriers';
      const method = courierId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { ok?: boolean; id?: number; error?: string };
      if (!res.ok) { setError(data.error ?? 'Save failed.'); return; }
      const id = courierId ?? data.id ?? 0;
      if (onSuccess) { onSuccess(id); } else { navigate('/admin/couriers'); }
    } catch { setError('An unexpected error occurred.'); }
    finally { setLoading(false); }
  }

  function onLogoFile(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { setError('Logo must be a PNG, JPG or WebP image.'); return; }
    if (file.size > 400 * 1024) { setError('Logo file is too large (max 400 KB).'); return; }
    const reader = new FileReader();
    reader.onload = () => { setError(''); set('logoUrl', String(reader.result)); };
    reader.onerror = () => setError('Could not read that file.');
    reader.readAsDataURL(file);
  }

  const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {error && (
        <div className="flex items-start gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Identity */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Courier Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="block text-xs font-medium text-muted-foreground mb-1">
              Courier Name *
            </label>
            <input id="name" type="text" required value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. FedEx, DHL, UPS" className={inputCls} />
          </div>
          <div>
            <label htmlFor="code" className="block text-xs font-medium text-muted-foreground mb-1">
              Courier Code *
              <span className="ml-1 text-muted-foreground/60 font-normal">(unique, uppercase)</span>
            </label>
            <input id="code" type="text" required value={form.code}
              onChange={(e) => set('code', e.target.value.toUpperCase())}
              placeholder="e.g. FEDEX, DHL, UPS" className={inputCls} />
          </div>
          <div>
            <label htmlFor="logoUrl" className="block text-xs font-medium text-muted-foreground mb-1">
              Logo (https URL)
              <span className="ml-1 text-muted-foreground/60 font-normal">(optional)</span>
            </label>
            <input id="logoUrl" type="text" value={form.logoUrl.startsWith('data:') ? '' : form.logoUrl}
              onChange={(e) => set('logoUrl', e.target.value)}
              placeholder="https://example.com/logo.png" className={inputCls} />
          </div>
          <div>
            <label htmlFor="logoFile" className="block text-xs font-medium text-muted-foreground mb-1">
              …or upload a logo
              <span className="ml-1 text-muted-foreground/60 font-normal">(PNG, JPG or WebP, max 400 KB)</span>
            </label>
            <input id="logoFile" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onLogoFile(e.target.files?.[0])} className="text-sm" />
            <p className="text-xs text-muted-foreground mt-1">Only upload logos you are permitted to use. Carrier logos are trademarks of their owners.</p>
            {form.logoUrl && <button type="button" onClick={() => set('logoUrl', '')} className="text-xs text-destructive mt-1 hover:underline">Remove logo</button>}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-xs font-medium text-muted-foreground mb-1">Description</label>
            <textarea id="description" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} className={`${inputCls} resize-none`} />
          </div>
          {form.logoUrl && (
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground mb-1">Logo preview</p>
              <img src={form.logoUrl} alt="Logo preview"
                className="h-12 w-auto max-w-[200px] object-contain border border-border rounded-lg p-1 bg-white"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            </div>
          )}
        </div>
      </div>

      {/* Contact */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Contact Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="website" className="block text-xs font-medium text-muted-foreground mb-1">Website</label>
            <input id="website" type="url" value={form.website}
              onChange={(e) => set('website', e.target.value)}
              placeholder="https://www.fedex.com" className={inputCls} />
          </div>
          <div>
            <label htmlFor="contactEmail" className="block text-xs font-medium text-muted-foreground mb-1">Contact Email</label>
            <input id="contactEmail" type="email" value={form.contactEmail}
              onChange={(e) => set('contactEmail', e.target.value)}
              placeholder="support@courier.com" className={inputCls} />
          </div>
          <div>
            <label htmlFor="contactPhone" className="block text-xs font-medium text-muted-foreground mb-1">Contact Phone</label>
            <input id="contactPhone" type="tel" value={form.contactPhone}
              onChange={(e) => set('contactPhone', e.target.value)}
              placeholder="+1 800 000 0000" className={inputCls} />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Internal Notes</h3>
        <textarea id="notes" rows={3} value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Account numbers, SLA terms, special handling notes…"
          className={`${inputCls} resize-none`} />
      </div>

      <div className="flex items-center gap-3 justify-end">
        <button type="button" onClick={() => navigate(-1)}
          className="px-4 py-2 text-sm border border-border rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
          Cancel
        </button>
        <button type="submit" disabled={loading}
          className="flex items-center gap-2 px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60">
          {loading && <Loader2 size={14} className="animate-spin" />}
          {courierId ? 'Save changes' : 'Add courier'}
        </button>
      </div>
    </form>
  );
}
