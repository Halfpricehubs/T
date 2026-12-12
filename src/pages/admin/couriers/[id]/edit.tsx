import { useState, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useParams, useNavigate } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import CourierForm from '@/components/admin/CourierForm';
import { Loader2 } from 'lucide-react';

interface CourierData {
  id: number;
  name: string;
  code: string;
  website: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  description: string | null;
}

function EditCourierContent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [courier, setCourier] = useState<CourierData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/couriers/${id}`)
      .then((r) => r.json())
      .then((d: { courier?: CourierData; error?: string }) => {
        if (d.error) { setError(d.error); return; }
        setCourier(d.courier ?? null);
      })
      .catch(() => setError('Could not load courier.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !courier) {
    return (
      <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-xl px-5 py-4 text-sm">
        {error || 'Courier not found.'}
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Edit {courier.name} — TRANSVORA Admin</title>
        <meta name="description" content={`Edit courier ${courier.name}.`} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Edit Courier {courier.name}</h1>
      <div className="max-w-2xl">
        <CourierForm
          courierId={courier.id}
          initialData={{
            name: courier.name,
            code: courier.code,
            website: courier.website ?? '',
            logoUrl: courier.logoUrl ?? '',
            contactEmail: courier.contactEmail ?? '',
            contactPhone: courier.contactPhone ?? '',
            notes: courier.notes ?? '',
            description: courier.description ?? '',
          }}
          onSuccess={() => navigate('/admin/couriers')}
        />
      </div>
    </>
  );
}

export default function EditCourierPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Edit Courier"
        breadcrumb={[
          { label: 'Couriers', href: '/admin/couriers' },
          { label: 'Edit' },
        ]}
      >
        <EditCourierContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
