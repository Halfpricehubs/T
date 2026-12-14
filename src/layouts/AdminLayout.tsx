import { type ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { signOut, useSession } from '@/lib/auth/auth-client.tsx';
import { useAdminMe, clearAdminMeCache } from '@/lib/admin-api';
import type { Permission } from '@/lib/permissions';
import {
  LayoutDashboard,
  Package,
  Truck,
  Users,
  Bell,
  MessageSquare,
  MailPlus,
  BarChart2,
  ShieldCheck,
  Settings,
  UserCog,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';

const navItems: { label: string; href: string; icon: typeof Package; permission?: Permission }[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Shipments', href: '/admin/shipments', icon: Package, permission: 'shipments.read' },
  { label: 'Couriers', href: '/admin/couriers', icon: Truck, permission: 'couriers.read' },
  { label: 'Customers', href: '/admin/customers', icon: Users, permission: 'customers.read' },
  { label: 'Notifications', href: '/admin/notifications', icon: Bell, permission: 'notifications.read' },
  { label: 'Messages', href: '/admin/messages', icon: MessageSquare, permission: 'notifications.read' },
  { label: 'Compose Email', href: '/admin/email', icon: MailPlus, permission: 'notifications.read' },
  { label: 'Reports', href: '/admin/reports', icon: BarChart2, permission: 'reports.view' },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: ShieldCheck, permission: 'audit.view' },
  { label: 'Settings', href: '/admin/settings', icon: Settings, permission: 'settings.manage' },
  { label: 'Account & Security', href: '/admin/account', icon: UserCog },
];

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
  breadcrumb?: { label: string; href?: string }[];
}

export default function AdminLayout({ children, title, breadcrumb }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user: sessionUser } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { me, can } = useAdminMe();

  async function handleSignOut() {
    clearAdminMeCache();
    await signOut();
    navigate('/admin/login');
  }

  const Sidebar = () => (
    <aside className="flex flex-col h-full bg-primary text-primary-foreground w-64 shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-primary-foreground/10">
        <Link to="/admin" onClick={() => setSidebarOpen(false)}>
          <img
            src="/transvora-logo.png"
            alt="TRANSVORA"
            width={1055}
            height={521}
            className="block h-12 w-auto object-contain rounded-md bg-white px-2 py-1"
          />
        </Link>
        <p className="text-xs text-primary-foreground/40 mt-1.5">Admin Portal</p>
      </div>

      {/* Nav */}
      <nav aria-label="Admin navigation" className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {navItems.filter((n) => !n.permission || can(n.permission)).map(({ label, href, icon: Icon }) => {
          const active = location.pathname === href || (href !== '/admin' && location.pathname.startsWith(href));
          return (
            <Link
              key={href}
              to={href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User + sign out */}
      <div className="px-4 py-4 border-t border-primary-foreground/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground text-xs font-bold shrink-0">
            {sessionUser?.name?.[0]?.toUpperCase() ?? sessionUser?.email?.[0]?.toUpperCase() ?? 'A'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary-foreground truncate">{sessionUser?.name ?? 'Admin'}</p>
            <p className="text-xs text-primary-foreground/40 truncate">{me?.roleLabel ?? sessionUser?.email ?? ''}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-primary-foreground/60 hover:bg-primary-foreground/10 hover:text-primary-foreground transition-colors"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-muted overflow-hidden admin-shell">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-col h-full">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full z-50">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 md:px-6 py-3 flex items-center gap-3 shrink-0">
          <button
            className="md:hidden p-1.5 rounded text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div className="flex-1 min-w-0">
            {breadcrumb && breadcrumb.length > 0 ? (
              <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
                {breadcrumb.map((crumb, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight size={13} className="text-muted-foreground" />}
                    {crumb.href ? (
                      <Link to={crumb.href} className="text-muted-foreground hover:text-foreground transition-colors">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-foreground font-medium">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </nav>
            ) : (
              <h1 className="text-sm font-semibold text-foreground truncate">{title ?? 'Dashboard'}</h1>
            )}
          </div>

          <button
            className="md:hidden p-1.5 rounded text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            style={{ display: sidebarOpen ? 'block' : 'none' }}
          >
            <X size={20} />
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
