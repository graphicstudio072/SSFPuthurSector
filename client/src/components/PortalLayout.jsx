import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
  X,
  Eye,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PortalLayout({ children, pageTitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isSector = user?.role === 'sector_admin';

  const navItems = isSector
    ? [
        { to: '/sector', label: 'Master Dashboard', icon: LayoutDashboard, end: true },
        { to: '/sector/units', label: 'Unit Management', icon: Building2 },
        { to: '/sector/candidates', label: 'Candidates', icon: Users },
        { to: '/sector/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
        { to: '/sector/reports', label: 'Reports & Export', icon: FileBarChart2 },
      ]
    : [{ to: '/unit', label: 'Attendance Dashboard', icon: LayoutDashboard, end: true }];

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const organizationScopeLabel = isSector
    ? 'SSF Puthoor Sector (HQ)'
    : `${user?.unitName || 'Assigned Unit'}${user?.unitCode ? ` (${user.unitCode})` : ''}`;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 flex flex-col bg-gradient-to-b from-teal-900 via-teal-800 to-emerald-900 text-white transition-all duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64 shrink-0 shadow-xl lg:shadow-none`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-teal-700/60">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-emerald-200" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <p className="text-sm font-bold tracking-wide text-white">SSF PUTHOOR</p>
                <p className="text-[11px] font-medium text-emerald-200 uppercase tracking-wider">
                  Sector Portal
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-teal-100 hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-teal-200/70">
              {isSector ? 'Sector Controls' : 'Unit View'}
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-teal-900 shadow-sm'
                      : 'text-teal-50/90 hover:bg-white/10 hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-teal-700/60">
          {!collapsed && (
            <div className="mb-3 px-3 py-2.5 rounded-xl bg-white/10 border border-white/10">
              <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">
                Signed in as
              </p>
              <p className="text-sm font-semibold text-white truncate mt-0.5">{user?.username}</p>
              <p className="text-xs text-teal-100/80 truncate">{organizationScopeLabel}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-teal-50 hover:bg-rose-500/20 hover:text-rose-100 transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-teal-700 transition-colors"
              aria-label="Toggle sidebar"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 truncate">
                {pageTitle || 'Dashboard'}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {organizationScopeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex flex-col items-end leading-tight">
              <span className="text-xs font-semibold text-slate-700">{organizationScopeLabel}</span>
              <span className="text-[11px] text-slate-500">User: {user?.username}</span>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                isSector
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-teal-50 text-teal-700 border-teal-200'
              }`}
            >
              {isSector ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Sector Admin</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Unit Admin (Read-Only)</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 hover:border-rose-200 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
