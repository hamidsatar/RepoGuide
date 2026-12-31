import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  FileBarChart2,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { cn } from '../utils/cn';
import { formatRelativeTime } from '../utils/formatters';

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/repositories/new')) return 'Add Repository';
  if (pathname.startsWith('/repositories/')) return 'Repository Details';
  if (pathname.startsWith('/repositories')) return 'My Repositories';
  if (pathname.startsWith('/analysis/reports/')) return 'Analysis Report';
  if (pathname.startsWith('/analysis')) return 'Analysis Reports';
  if (pathname.startsWith('/assistant') || pathname.startsWith('/conversations')) return 'AI Assistant';
  if (pathname.startsWith('/profile')) return 'Profile / Settings';
  if (pathname.startsWith('/admin/users')) return 'Users';
  if (pathname.startsWith('/admin')) return 'Admin';
  return 'RepoGuide';
}

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/repositories', label: 'My Repositories', icon: FolderGit2, end: false },
  { to: '/analysis', label: 'Analysis Reports', icon: FileBarChart2, end: false },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles, end: false },
  { to: '/profile', label: 'Profile / Settings', icon: Settings, end: true },
] as const;

export function WorkspaceLayout() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { recentHistory, clearHistory } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = profile?.name || user?.displayName || 'Developer';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const renderNavContent = (isMobile = false) => {
    const isNarrow = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col bg-[#0d0f15] border-r border-white/[0.06]">
        <div
          className={cn(
            'h-16 flex items-center border-b border-white/[0.06] shrink-0',
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          )}
        >
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-white whitespace-nowrap"
            style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(59,130,246,0.28)]">
              <GitBranch className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            </span>
            {!isNarrow && <span>RepoGuide</span>}
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={isNarrow ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-lg text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap',
                    isNarrow ? 'justify-center h-10 w-10 mx-auto' : 'gap-2.5 px-3 h-10',
                    isActive
                      ? 'bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isNarrow && <span>{item.label}</span>}
              </NavLink>
            );
          })}

          {isAdmin && (
            <div className="pt-4 mt-4 border-t border-white/[0.06] space-y-1">
              {!isNarrow && (
                <p className="px-3 pb-1 text-[11px] font-medium text-slate-500">Administration</p>
              )}
              <NavLink
                to="/admin/users"
                title={isNarrow ? 'Users' : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-lg text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap',
                    isNarrow ? 'justify-center h-10 w-10 mx-auto' : 'gap-2.5 px-3 h-10',
                    isActive
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                  )
                }
              >
                <Users className="h-4 w-4 shrink-0" />
                {!isNarrow && <span>Manage Users</span>}
              </NavLink>
            </div>
          )}
        </nav>

        {!isMobile && (
          <div className="p-2.5 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'w-full flex items-center rounded-lg h-9 text-xs text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] transition-colors cursor-pointer',
                isNarrow ? 'justify-center' : 'gap-2 px-3'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 shrink-0" />
                  <span>Collapse sidebar</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#0a0b0f] text-[#f1f5f9]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200',
          collapsed ? 'w-[68px]' : 'w-60'
        )}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[82vw] h-full">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-white/[0.06] bg-[#0a0b0f]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-200 truncate">
              {getPageTitle(location.pathname)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {recentHistory.length > 0 && (
                  <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-blue-400" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#12151f] border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.55)] overflow-hidden z-40">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                    <span className="text-xs font-semibold text-white">Notifications</span>
                    {recentHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={clearHistory}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.05]">
                    {recentHistory.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        You&apos;re all caught up.
                      </p>
                    ) : (
                      recentHistory.map((item) => (
                        <div key={item.id} className="px-4 py-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-100 truncate">{item.title}</span>
                            <span className="text-slate-500 shrink-0 tabular-nums">
                              {formatRelativeTime(new Date(item.createdAt))}
                            </span>
                          </div>
                          {item.message && <p className="mt-0.5 text-slate-400">{item.message}</p>}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
                aria-label="Account menu"
              >
                <span className="h-7 w-7 rounded-md bg-gradient-to-br from-blue-500/25 to-violet-500/25 border border-white/[0.1] text-slate-100 text-xs font-semibold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-sm text-slate-200 max-w-[140px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500 hidden sm:inline" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#12151f] border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.55)] overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-white/[0.06]">
                    <p className="text-sm font-medium text-white truncate">{displayName}</p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      to="/profile"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/[0.06] hover:text-white"
                    >
                      <Settings className="h-4 w-4" />
                      Profile / Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1320px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
