import { useState, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useParams, useNavigate } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import ShipmentForm from '@/components/admin/ShipmentForm';
import { Loader2 } from 'lucide-react';

type ShipmentData = Record<string, string | number | null> & { transvRef: string; status: string };

function EditShipmentContent() {
  const { ref } = useParams<{ ref: string }>();
  const navigate = useNavigate();
  const [shipment, setShipment] = useState<ShipmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ref) return;
    fetch(`/api/admin/shipments/${ref}`)
      .then((r) => r.json())
      .then((d: { shipment?: ShipmentData; error?: string }) => {
        if (d.error) { setError(d.error); return; }
        setShipment(d.shipment ?? null);
      })
      .catch(() => setError('Could not load shipment.'))
      .finally(() => setLoading(false));
  }, [ref]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl px-5 py-4 text-sm">
        {error || 'Shipment not found.'}
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Edit {shipment.transvRef} — TRANSVORA Admin</title>
        <meta name="description" content={`Edit shipment ${shipment.transvRef}.`} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Edit Shipment {shipment.transvRef}</h1>
      <div className="max-w-3xl">
        <ShipmentForm
          transvRef={shipment.transvRef}
          initialData={{ ...Object.fromEntries(
            Object.entries(shipment).map(([k, val]) => [k, val === null || val === undefined ? '' : typeof val === 'number' || typeof val === 'string' ? String(val) : val]),
          ), publicTrackingEnabled: Number(shipment.publicTrackingEnabled) === 1, customerInfoVisible: Number(shipment.customerInfoVisible) === 1, showPackageDescription: Number(shipment.showPackageDescription) === 1 } as never}

          onSuccess={(savedRef) => navigate(`/admin/shipments/${savedRef}`)}
        />
      </div>
    </>
  );
}

export default function EditShipmentPage() {
  const { ref } = useParams<{ ref: string }>();
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Edit Shipment"
        breadcrumb={[
          { label: 'Shipments', href: '/admin/shipments' },
          { label: ref ?? '', href: `/admin/shipments/${ref}` },
          { label: 'Edit' },
        ]}
      >
        <EditShipmentContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
