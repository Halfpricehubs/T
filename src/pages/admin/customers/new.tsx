import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import CustomerForm from '@/components/admin/CustomerForm';

function NewCustomerContent() {
  return (
    <>
      <Helmet>
        <title>Add Customer — TRANSVORA Admin</title>
        <meta name="description" content="Add a new customer record to TRANSVORA." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Add New Customer</h1>
      <div className="max-w-2xl">
        <CustomerForm />
      </div>
    </>
  );
}

export default function NewCustomerPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Add Customer"
        breadcrumb={[
          { label: 'Customers', href: '/admin/customers' },
          { label: 'Add Customer' },
        ]}
      >
        <NewCustomerContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
