import { RouteObject } from 'react-router';
import HomePage from './pages/index';
import TrackPage from './pages/track';
import TrackResultPage from './pages/track/[ref]';
import ServicesPage from './pages/services';
import HowItWorksPage from './pages/how-it-works';
import AboutPage from './pages/about';
import ContactPage from './pages/contact';
import FaqPage from './pages/faq';
import PrivacyPage from './pages/privacy';
import TermsPage from './pages/terms';
import AdminLoginPage from './pages/admin/login';
import AdminDashboardPage from './pages/admin/index';
import AdminSetupPage from './pages/admin/setup';
import AdminForgotPasswordPage from './pages/admin/forgot-password';
import AdminResetPasswordPage from './pages/admin/reset-password';
import AdminAccountPage from './pages/admin/account';
import AdminAuditLogsPage from './pages/admin/audit-logs/index';
import AdminSettingsPage from './pages/admin/settings/index';
import AdminReportsPage from './pages/admin/reports/index';
import AdminNotificationsPage from './pages/admin/notifications/index';
import AdminMessagesPage from './pages/admin/messages/index';
import AdminEmailPage from './pages/admin/email/index';
import AdminCustomersPage from './pages/admin/customers/index';
import NewCustomerPage from './pages/admin/customers/new';
import CustomerDetailPage from './pages/admin/customers/[id]/index';
import EditCustomerPage from './pages/admin/customers/[id]/edit';
import AdminCouriersPage from './pages/admin/couriers/index';
import NewCourierPage from './pages/admin/couriers/new';
import EditCourierPage from './pages/admin/couriers/[id]/edit';
import AdminShipmentsPage from './pages/admin/shipments/index';
import NewShipmentPage from './pages/admin/shipments/new';
import AdminShipmentDetailPage from './pages/admin/shipments/[ref]/index';
import EditShipmentPage from './pages/admin/shipments/[ref]/edit';
// Eager import so renderToString doesn't hit a Suspense boundary on 404 routes
// and abort to client rendering. The prod 404 page is tiny; the dev-tools
// variant stays lazy because it pulls in dev-only code we don't want in
// production bundles.
import ProdNotFoundPage from './pages/_404';

const NotFoundPage = ProdNotFoundPage;

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/track',
    element: <TrackPage />,
  },
  {
    path: '/track/:ref',
    element: <TrackResultPage />,
  },
  { path: '/services', element: <ServicesPage /> },
  { path: '/how-it-works', element: <HowItWorksPage /> },
  { path: '/about', element: <AboutPage /> },
  { path: '/contact', element: <ContactPage /> },
  { path: '/faq', element: <FaqPage /> },
  { path: '/privacy', element: <PrivacyPage /> },
  { path: '/terms', element: <TermsPage /> },
  { path: '/admin/setup', element: <AdminSetupPage /> },
  { path: '/admin/login', element: <AdminLoginPage /> },
  { path: '/admin/forgot-password', element: <AdminForgotPasswordPage /> },
  { path: '/admin/reset-password', element: <AdminResetPasswordPage /> },
  { path: '/admin/account', element: <AdminAccountPage /> },
  { path: '/admin', element: <AdminDashboardPage /> },
  { path: '/admin/reports', element: <AdminReportsPage /> },
  { path: '/admin/audit-logs', element: <AdminAuditLogsPage /> },
  { path: '/admin/settings', element: <AdminSettingsPage /> },
  { path: '/admin/notifications', element: <AdminNotificationsPage /> },
  { path: '/admin/messages', element: <AdminMessagesPage /> },
  { path: '/admin/email', element: <AdminEmailPage /> },
  { path: '/admin/customers', element: <AdminCustomersPage /> },
  { path: '/admin/customers/new', element: <NewCustomerPage /> },
  { path: '/admin/customers/:id', element: <CustomerDetailPage /> },
  { path: '/admin/customers/:id/edit', element: <EditCustomerPage /> },
  { path: '/admin/couriers', element: <AdminCouriersPage /> },
  { path: '/admin/couriers/new', element: <NewCourierPage /> },
  { path: '/admin/couriers/:id/edit', element: <EditCourierPage /> },
  { path: '/admin/shipments', element: <AdminShipmentsPage /> },
  { path: '/admin/shipments/new', element: <NewShipmentPage /> },
  { path: '/admin/shipments/:ref', element: <AdminShipmentDetailPage /> },
  { path: '/admin/shipments/:ref/edit', element: <EditShipmentPage /> },
  {
    id: 'airo-not-found',
    path: '*',
    element: <NotFoundPage />,
  },
];

// Types for type-safe navigation
export type Path = '/' | '/track' | '/track/:ref' | '/services' | '/how-it-works' | '/about' | '/contact' | '/faq' | '/privacy' | '/terms' | '/admin' | '/admin/login' | '/admin/forgot-password' | '/admin/reset-password' | '/admin/account' | '/admin/reports' | '/admin/notifications' | '/admin/customers' | '/admin/customers/new' | '/admin/customers/:id' | '/admin/customers/:id/edit' | '/admin/couriers' | '/admin/couriers/new' | '/admin/couriers/:id/edit' | '/admin/shipments' | '/admin/shipments/new' | '/admin/shipments/:ref' | '/admin/shipments/:ref/edit';

export type Params = Record<string, string | undefined>;
