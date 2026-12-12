import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import ShipmentForm from '@/components/admin/ShipmentForm';

function NewShipmentContent() {
  return (
    <>
      <Helmet>
        <title>New Shipment — TRANSVORA Admin</title>
        <meta name="description" content="Create a new TRANSVORA shipment." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Create New Shipment</h1>
      <div className="max-w-3xl">
        <ShipmentForm />
      </div>
    </>
  );
}

export default function NewShipmentPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="New Shipment"
        breadcrumb={[
          { label: 'Shipments', href: '/admin/shipments' },
          { label: 'New Shipment' },
        ]}
      >
        <NewShipmentContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
