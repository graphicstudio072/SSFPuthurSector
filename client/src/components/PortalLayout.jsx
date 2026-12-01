import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarCheck2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Eye,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth, usePortal } from '../context/AuthContext';

export default function PortalLayout({ children, pageTitle }) {
  const { user, logout } = useAuth();
  const { logoUrl } = usePortal();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileOpen]);

  const isSector = user?.role === 'sector_admin';
  const isSecretariat = user?.role === 'secretariat_member';

  const navItems = isSector
    ? [
        { to: '/sector', label: 'Master Dashboard', icon: LayoutDashboard, end: true },
        { to: '/sector/units', label: 'Unit Management', icon: Building2 },
        { to: '/sector/candidates', label: 'Candidates', icon: Users },
        { to: '/sector/secretariat', label: 'Secretariat Members', icon: UserCheck },
        { to: '/sector/secretariat-attendance', label: 'Secretariat Attendance', icon: ClipboardList },
        { to: '/sector/events', label: 'Events & Sessions', icon: CalendarCheck2 },
        { to: '/sector/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
        { to: '/sector/reports', label: 'Reports & Export', icon: FileBarChart2 },
        { to: '/sector/settings', label: 'Portal Settings', icon: Settings },
        { to: '/sector/settings/theme', label: 'Theme Settings', icon: Palette },
      ]
    : isSecretariat
    ? [{ to: '/secretariat', label: 'Secretariat Dashboard', icon: LayoutDashboard, end: true }]
    : [{ to: '/unit', label: 'Attendance Dashboard', icon: LayoutDashboard, end: true }];

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const organizationScopeLabel = isSector
    ? 'SSF Puthoor Sector (HQ)'
    : isSecretariat
    ? user?.designation || 'Secretariat Member'
    : `${user?.unitName || 'Assigned Unit'}`;

  const roleLabel = isSector
    ? 'Sector Admin'
    : isSecretariat
    ? 'Secretariat Member'
    : 'Unit Admin';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar - Locked to viewport height in standard left column, non-floating on desktop */}
      <aside
        className={`no-print fixed lg:sticky lg:top-0 lg:self-start h-screen inset-y-0 left-0 z-40 flex flex-col bg-[var(--color-sidebar,#064e3b)] text-[var(--color-sidebar-text,#ffffff)] transition-all duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64 shrink-0 shadow-xl lg:shadow-none`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt="Site Logo" className="h-full w-full object-cover rounded-xl" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-emerald-200" />
              )}
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <p className="text-sm font-bold tracking-wide text-white">SSF PUTHOOR</p>
                <p className="text-[11px] font-medium text-emerald-200 uppercase tracking-wider">Sector Portal</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-teal-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links - Scrollable area with non-floating Logout anchored via mt-auto */}
        <nav className="flex-1 flex flex-col px-3 py-5 overflow-y-auto">
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
                {isSector ? 'Sector Controls' : isSecretariat ? 'Member Portal' : 'Unit View'}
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
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    } ${collapsed ? 'justify-center' : ''}`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>

          <div className="mt-auto pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-rose-500/20 hover:text-rose-100 transition-colors cursor-pointer ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-teal-700 transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 truncate">{pageTitle || 'Dashboard'}</h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">{organizationScopeLabel}</p>
            </div>
          </div>

          {/* Consolidated Profile Trigger & Dropdown Menu */}
          <div className="relative shrink-0" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 border border-slate-200 text-slate-800 transition-colors cursor-pointer select-none"
            >
              <div className="h-7 w-7 rounded-full bg-[var(--color-primary,#0f766e)] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {user?.username ? user.username.charAt(0) : <User className="h-3.5 w-3.5" />}
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight pr-1">
                <span className="text-xs font-semibold text-slate-800 max-w-[120px] truncate">
                  {user?.username || 'Profile'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {roleLabel}
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Profile Dropdown Panel */}
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Signed In As</p>
                  <p className="text-sm font-bold text-slate-800 truncate mt-0.5">
                    {isSecretariat ? user?.fullName || user?.username : user?.username}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        isSector
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-teal-50 text-teal-700 border border-teal-200'
                      }`}
                    >
                      {isSector ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : isSecretariat ? (
                        <UserCheck className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                      {roleLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 truncate">
                    {organizationScopeLabel}
                  </p>
                </div>

                <div className="px-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 shrink-0 text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
