import { useState, useEffect } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useParams, useNavigate } from 'react-router';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import CustomerForm, { type CustomerFormData } from '@/components/admin/CustomerForm';
import { Loader2 } from 'lucide-react';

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
}

function EditCustomerContent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/customers/${id}`)
      .then((r) => r.json())
      .then((d: { customer?: CustomerDetail; error?: string }) => {
        if (d.error) { setError(d.error); return; }
        setCustomer(d.customer ?? null);
      })
      .catch(() => setError('Could not load customer.'))
      .finally(() => setLoading(false));
  }, [id]);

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

  const initialData: Partial<CustomerFormData> = {
    fullName: customer.fullName,
    companyName: customer.companyName ?? '',
    email: customer.email ?? '',
    phone: customer.phone ?? '',
    addressLine1: customer.addressLine1 ?? '',
    addressLine2: customer.addressLine2 ?? '',
    city: customer.city ?? '',
    stateRegion: customer.stateRegion ?? '',
    postalCode: customer.postalCode ?? '',
    country: customer.country ?? '',
    notes: customer.notes ?? '',
  };

  return (
    <>
      <Helmet>
        <title>Edit {customer.fullName} — TRANSVORA Admin</title>
        <meta name="description" content={`Edit customer record for ${customer.fullName}.`} />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Edit Customer {customer.fullName}</h1>
      <div className="max-w-2xl">
        <CustomerForm
          customerId={customer.id}
          initialData={initialData}
          onSuccess={() => navigate(`/admin/customers/${customer.id}`)}
        />
      </div>
    </>
  );
}

export default function EditCustomerPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Edit Customer"
        breadcrumb={[
          { label: 'Customers', href: '/admin/customers' },
          { label: 'Edit' },
        ]}
      >
        <EditCustomerContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
