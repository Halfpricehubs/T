import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { AlertCircle, Loader2 } from 'lucide-react';

export interface CustomerFormData {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateRegion: string;
  postalCode: string;
  country: string;
  notes: string;
}

const EMPTY: CustomerFormData = {
  fullName: '', companyName: '', email: '', phone: '',
  addressLine1: '', addressLine2: '', city: '', stateRegion: '',
  postalCode: '', country: '', notes: '',
};

interface CustomerFormProps {
  initialData?: Partial<CustomerFormData>;
  customerId?: number;
  onSuccess?: (id: number) => void;
}

export default function CustomerForm({ initialData, customerId, onSuccess }: CustomerFormProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<CustomerFormData>({ ...EMPTY, ...initialData });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(field: keyof CustomerFormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const url = customerId ? `/api/admin/customers/${customerId}` : '/api/admin/customers';
      const method = customerId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { ok?: boolean; id?: number; error?: string };
      if (!res.ok) { setError(data.error ?? 'Save failed.'); return; }
      const id = customerId ?? data.id ?? 0;
      if (onSuccess) { onSuccess(id); } else { navigate('/admin/customers'); }
    } catch { setError('An unexpected error occurred.'); }
    finally { setLoading(false); }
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
        <h3 className="text-sm font-semibold text-foreground mb-4">Customer Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fullName" className="block text-xs font-medium text-muted-foreground mb-1">
              Full Name <span className="text-destructive">*</span>
            </label>
            <input id="fullName" type="text" required value={form.fullName}
              onChange={(e) => set('fullName', e.target.value)}
              placeholder="Jane Smith" className={inputCls} />
          </div>
          <div>
            <label htmlFor="companyName" className="block text-xs font-medium text-muted-foreground mb-1">
              Company Name
            </label>
            <input id="companyName" type="text" value={form.companyName}
              onChange={(e) => set('companyName', e.target.value)}
              placeholder="Acme Corp" className={inputCls} />
          </div>
        </div>
      </div>

      {/* Contact — admin-only, never shown publicly */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Contact Information</h3>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Admin only</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-muted-foreground mb-1">Email</label>
            <input id="email" type="email" value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder="jane@example.com" className={inputCls} />
          </div>
          <div>
            <label htmlFor="phone" className="block text-xs font-medium text-muted-foreground mb-1">Phone</label>
            <input id="phone" type="tel" value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="+1 555 000 0000" className={inputCls} />
          </div>
        </div>
      </div>

      {/* Address — admin-only */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Address</h3>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Admin only</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="addressLine1" className="block text-xs font-medium text-muted-foreground mb-1">Address Line 1</label>
            <input id="addressLine1" type="text" value={form.addressLine1}
              onChange={(e) => set('addressLine1', e.target.value)}
              placeholder="123 Main Street" className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="addressLine2" className="block text-xs font-medium text-muted-foreground mb-1">Address Line 2</label>
            <input id="addressLine2" type="text" value={form.addressLine2}
              onChange={(e) => set('addressLine2', e.target.value)}
              placeholder="Suite 4B" className={inputCls} />
          </div>
          <div>
            <label htmlFor="city" className="block text-xs font-medium text-muted-foreground mb-1">City</label>
            <input id="city" type="text" value={form.city}
              onChange={(e) => set('city', e.target.value)}
              placeholder="Lagos" className={inputCls} />
          </div>
          <div>
            <label htmlFor="stateRegion" className="block text-xs font-medium text-muted-foreground mb-1">State / Region</label>
            <input id="stateRegion" type="text" value={form.stateRegion}
              onChange={(e) => set('stateRegion', e.target.value)}
              placeholder="Lagos State" className={inputCls} />
          </div>
          <div>
            <label htmlFor="postalCode" className="block text-xs font-medium text-muted-foreground mb-1">Postal Code</label>
            <input id="postalCode" type="text" value={form.postalCode}
              onChange={(e) => set('postalCode', e.target.value)}
              placeholder="100001" className={inputCls} />
          </div>
          <div>
            <label htmlFor="country" className="block text-xs font-medium text-muted-foreground mb-1">Country</label>
            <input id="country" type="text" value={form.country}
              onChange={(e) => set('country', e.target.value)}
              placeholder="Nigeria" className={inputCls} />
          </div>
        </div>
      </div>

      {/* Internal Notes */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Internal Notes</h3>
        <textarea id="notes" rows={3} value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Account preferences, special handling, billing notes…"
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
          {customerId ? 'Save changes' : 'Add customer'}
        </button>
      </div>
    </form>
  );
}
