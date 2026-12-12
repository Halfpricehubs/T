import { useState, useEffect, type ElementType } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useParams, Link } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import {
  Edit, Archive, ArchiveRestore, Loader2, Package, Building2,
  Mail, Phone, MapPin, FileText, ExternalLink,
} from 'lucide-react';

interface CustomerDetail {
  id: number;
  fullName: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  stateRegion: string | null;
  postalCode: string | null;
  country: string | null;
  notes: string | null;
  isArchived: number;
  createdAt: string | null;
}

interface ShipmentRow {
  id: number;
  transvRef: string;
  status: string;
  description: string | null;
  estimatedDelivery: string | null;
  createdAt: string | null;
  courierName: string | null;
  courierCode: string | null;
}

const STATUS_STYLES: Record<string, string> = {
  registered: 'bg-muted text-muted-foreground',
  picked_up: 'bg-secondary/15 text-secondary',
  in_transit: 'bg-info/15 text-info',
  out_for_delivery: 'bg-warning/15 text-warning-foreground',
  delivered: 'bg-accent/15 text-accent',
  delayed: 'bg-warning/20 text-warning-foreground',
  exception: 'bg-destructive/15 text-destructive',
  returned: 'bg-muted text-muted-foreground',
};

function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, ' ').replace(/w/g, (c) => c.toUpperCase());
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLES[status] ?? 'bg-muted text-muted-foreground'}`}>
      {label}
    </span>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={14} className="text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground break-words">{value}</p>
      </div>
    </div>
  );
}

function CustomerDetailContent() {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/customers/${id}`)
      .then((r) => r.json())
      .then((d: { customer?: CustomerDetail; shipments?: ShipmentRow[]; error?: string }) => {
        if (d.error) { setError(d.error); return; }
        setCustomer(d.customer ?? null);
        setShipments(d.shipments ?? []);
      })
      .catch(() => setError('Could not load customer.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function toggleArchive() {
    if (!customer) return;
    setArchiving(true);
    try {
      const newVal = customer.isArchived === 1 ? 0 : 1;
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: newVal }),
      });
      if (res.ok) setCustomer((prev) => prev ? { ...prev, isArchived: newVal } : prev);
    } catch { /* silent */ }
    finally { setArchiving(false); }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl px-5 py-4 text-sm">
        {error || 'Customer not found.'}
      </div>
    );
  }

  const addressParts = [
    customer.addressLine1, customer.addressLine2,
    customer.city, customer.stateRegion, customer.postalCode, customer.country,
  ].filter(Boolean);

  return (
    <>
      <Helmet>
        <title>{customer.fullName} — TRANSVORA Admin</title>
        <meta name="description" content={`Customer record for ${customer.fullName}.`} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Customer: {customer.fullName}</h1>

      {/* Header card */}
      <div className="bg-card border border-border rounded-xl p-5 mb-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shrink-0">
              <span className="text-primary-foreground text-lg font-bold">
                {customer.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">{customer.fullName}</h2>
              {customer.companyName && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <Building2 size={13} />
                  {customer.companyName}
                </p>
              )}
              <span className={`inline-block mt-2 text-xs font-medium px-2 py-0.5 rounded-full ${
                customer.isArchived ? 'bg-muted text-muted-foreground' : 'bg-accent/15 text-accent'
              }`}>
                {customer.isArchived ? 'Archived' : 'Active'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link to={`/admin/customers/${customer.id}/edit`}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <Edit size={14} />
              Edit
            </Link>
            <button onClick={toggleArchive} disabled={archiving}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors disabled:opacity-50 ${
                customer.isArchived
                  ? 'border-accent/30 text-accent hover:bg-accent/10'
                  : 'border-destructive/30 text-destructive hover:bg-destructive/10'
              }`}>
              {archiving ? <Loader2 size={14} className="animate-spin" /> : customer.isArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
              {customer.isArchived ? 'Unarchive' : 'Archive'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Contact & address */}
        <div className="lg:col-span-1 flex flex-col gap-5">
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Contact</h3>
              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Admin only</span>
            </div>
            <div className="flex flex-col gap-3">
              {customer.email
                ? <InfoRow icon={Mail} label="Email" value={customer.email} />
                : <p className="text-xs text-muted-foreground/50 italic">No email on file</p>
              }
              {customer.phone && <InfoRow icon={Phone} label="Phone" value={customer.phone} />}
            </div>
          </div>

          {addressParts.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground">Address</h3>
                <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Admin only</span>
              </div>
              <InfoRow icon={MapPin} label="Address" value={addressParts.join(', ')} />
            </div>
          )}

          {customer.notes && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Internal Notes</h3>
              <div className="flex items-start gap-2">
                <FileText size={14} className="text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{customer.notes}</p>
              </div>
            </div>
          )}
        </div>

        {/* Shipments */}
        <div className="lg:col-span-2">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Package size={15} />
                Shipments
                <span className="text-xs font-normal text-muted-foreground">({shipments.length})</span>
              </h3>
              <Link to={`/admin/shipments/new?customerId=${customer.id}`}
                className="text-xs text-secondary hover:underline">
                + New shipment
              </Link>
            </div>
            {shipments.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                No shipments linked to this customer yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {shipments.map((s) => (
                  <div key={s.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-foreground">{s.transvRef}</span>
                        <StatusBadge status={s.status} />
                        {s.courierCode && (
                          <span className="text-xs text-muted-foreground">{s.courierCode}</span>
                        )}
                      </div>
                      {s.description && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{s.description}</p>
                      )}
                    </div>
                    <Link to={`/admin/shipments/${s.transvRef}`}
                      className="shrink-0 p-1.5 rounded text-muted-foreground hover:text-secondary transition-colors">
                      <ExternalLink size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function CustomerDetailPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Customer"
        breadcrumb={[
          { label: 'Customers', href: '/admin/customers' },
          { label: 'Detail' },
        ]}
      >
        <CustomerDetailContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
