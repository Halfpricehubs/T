import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import CourierForm from '@/components/admin/CourierForm';

function NewCourierContent() {
  return (
    <>
      <Helmet>
        <title>Add Courier — TRANSVORA Admin</title>
        <meta name="description" content="Add a new courier partner to TRANSVORA." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Add New Courier</h1>
      <div className="max-w-2xl">
        <CourierForm />
      </div>
    </>
  );
}

export default function NewCourierPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Add Courier"
        breadcrumb={[
          { label: 'Couriers', href: '/admin/couriers' },
          { label: 'Add Courier' },
        ]}
      >
        <NewCourierContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
