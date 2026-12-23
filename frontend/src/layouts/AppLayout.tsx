import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  BrainCircuit,
  Briefcase,
  Building2,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  FileText,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { cn } from '@/utils/format';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles?: string[];
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'AI Predictions', to: '/ai-predictions', icon: BrainCircuit },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Projects', to: '/projects', icon: Building2 },
      { label: 'Scheduling', to: '/scheduling', icon: CalendarRange },
      { label: 'Progress & Issues', to: '/progress', icon: Activity },
      { label: 'Contractors', to: '/contractors', icon: Briefcase },
    ],
  },
  {
    title: 'Resources',
    items: [
      { label: 'Materials & Stock', to: '/inventory', icon: Package },
      { label: 'Labour Force', to: '/labour', icon: HardHat },
      { label: 'Equipment Fleet', to: '/equipment', icon: Truck },
    ],
  },
  {
    title: 'Finance & Docs',
    items: [
      { label: 'Budgets & Costs', to: '/budgets', icon: Wallet },
      { label: 'Financial Analytics', to: '/analytics', icon: BarChart3 },
      { label: 'Documents', to: '/documents', icon: FileText },
      { label: 'Notifications', to: '/notifications', icon: Bell },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Users & Orgs', to: '/admin', icon: Users, roles: ['super_admin'] },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get('/notifications/unread-count/');
        if (active) setUnreadCount(data.unread_count || 0);
      } catch {
        // silent
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-charcoal text-offwhite">
      <div className={cn('flex h-16 items-center border-b border-offwhite/10 px-4', collapsed && !isMobile ? 'justify-center' : 'justify-between')}>
        <Link to="/dashboard" className="min-w-0">
          <Logo inverted compact={collapsed && !isMobile} />
        </Link>
        {isMobile ? (
          <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-offwhite/70 hover:bg-offwhite/10">
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-md p-1 text-offwhite/50 transition-colors hover:bg-offwhite/10 hover:text-offwhite lg:block"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.roles || (user && item.roles.includes(user.role))
          );
          if (!visibleItems.length) return null;
          return (
            <div key={group.title}>
              {(!collapsed || isMobile) && (
                <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-offwhite/35">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all',
                          collapsed && !isMobile && 'justify-center px-2',
                          isActive
                            ? 'bg-offwhite/10 text-offwhite'
                            : 'text-offwhite/65 hover:bg-offwhite/5 hover:text-offwhite'
                        )
                      }
                      title={collapsed && !isMobile ? item.label : undefined}
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="sidebarActiveBar"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-safety"
                            />
                          )}
                          <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-safety' : 'text-offwhite/55 group-hover:text-offwhite')} />
                          {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                          {(!collapsed || isMobile) && item.to === '/notifications' && unreadCount > 0 && (
                            <span className="ml-auto rounded-full bg-safety px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {unreadCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-offwhite/10 p-3">
        <div className={cn('flex items-center gap-3 rounded-lg bg-offwhite/5 p-2.5', collapsed && !isMobile && 'justify-center')}>
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
            style={{ backgroundColor: user?.avatar_color || '#E97835' }}
          >
            {user?.first_name?.[0] || 'U'}
            {user?.last_name?.[0] || ''}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-offwhite">{user?.full_name}</div>
              <div className="truncate text-[10px] text-offwhite/50">{user?.role_display}</div>
            </div>
          )}
          {(!collapsed || isMobile) && (
            <button
              onClick={handleLogout}
              className="rounded-md p-1.5 text-offwhite/50 transition-colors hover:bg-offwhite/10 hover:text-safety"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-offwhite">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="sticky top-0 hidden h-screen shrink-0 shadow-sidebar lg:block"
      >
        {renderSidebarContent(false)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-charcoal-950/60"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-y-0 left-0 w-64 shadow-sidebar"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-charcoal/10 bg-offwhite/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-charcoal hover:bg-charcoal/5 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-charcoal-400 sm:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-forest" />
              <span className="font-semibold text-charcoal">{user?.organization_name || 'BuildIntel Workspace'}</span>
              <span className="text-concrete">•</span>
              <span className="rounded border border-charcoal/15 bg-white px-2 py-0.5 text-[11px] font-medium text-charcoal-600">
                {user?.role_display}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/ai-predictions"
              className="hidden items-center gap-1.5 rounded-lg border border-safety/30 bg-safety-50 px-3 py-1.5 text-xs font-semibold text-safety-700 transition-colors hover:bg-safety-100 sm:inline-flex"
            >
              <BrainCircuit className="h-3.5 w-3.5" />
              Run ML Forecast
            </Link>
            <Link
              to="/notifications"
              className="relative rounded-lg border border-charcoal/10 bg-white p-2 text-charcoal-500 transition-colors hover:border-charcoal/25 hover:text-charcoal"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-safety px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="mx-auto max-w-[1440px]"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};
