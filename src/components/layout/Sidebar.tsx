import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CloudRain,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  PlusSquare,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../utils/routes';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  alertCount: number;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
  isWeather?: boolean;
}

const WORKSPACE_ITEMS: NavItem[] = [
  { to: ROUTES.dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.trips, label: 'My Trips', icon: MapPin, matchPrefix: '/trips' },
  { to: ROUTES.plan, label: 'Plan a Trip', icon: PlusSquare },
  { to: ROUTES.budget, label: 'Budget & Expenses', icon: Wallet },
  { to: ROUTES.weather, label: 'Weather Intelligence', icon: CloudRain, isWeather: true },
];

const PERSONAL_ITEMS: NavItem[] = [
  { to: ROUTES.saved, label: 'Saved Places', icon: Bookmark },
  { to: ROUTES.profile, label: 'Profile & Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  alertCount,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const isActive = (item: NavItem) => {
    if (item.matchPrefix) {
      return pathname === item.to || pathname.startsWith(`${item.matchPrefix}/`);
    }
    return pathname === item.to;
  };

  const handleSignOut = async () => {
    await signOut();
    onCloseMobile();
    navigate(ROUTES.landing, { replace: true });
  };

  const renderNavItem = (item: NavItem, isMobile: boolean) => {
    const Icon = item.icon;
    const active = isActive(item);
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={() => {
          if (isMobile) onCloseMobile();
        }}
        title={collapsed && !isMobile ? item.label : undefined}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
          active
            ? 'bg-teal-500/12 text-teal-600 dark:text-teal-300 border border-teal-500/25'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white border border-transparent'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-500 dark:text-teal-400' : ''}`} />
        {(!collapsed || isMobile) && <span className="flex-1 text-left truncate">{item.label}</span>}
        {(!collapsed || isMobile) && item.isWeather && alertCount > 0 && (
          <span className="font-mono text-xs font-semibold text-[#F97066] tabular-nums">
            {alertCount}
          </span>
        )}
      </Link>
    );
  };

  const initials = (profile?.fullName || 'T').slice(0, 1).toUpperCase();

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-white/[0.08]">
        <Link
          to={ROUTES.landing}
          onClick={() => {
            if (isMobile) onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-teal-400" />
          </span>
          {(!collapsed || isMobile) && (
            <span className="font-display font-bold tracking-tight text-base text-slate-900 dark:text-white whitespace-nowrap">
              WANDERLY
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Workspace navigation">
        <div>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              Workspace
            </p>
          )}
          <div className="space-y-1">
            {WORKSPACE_ITEMS.map((item) => renderNavItem(item, isMobile))}
          </div>
        </div>

        <div>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              Account
            </p>
          )}
          <div className="space-y-1">
            {PERSONAL_ITEMS.map((item) => renderNavItem(item, isMobile))}
          </div>
        </div>
      </nav>

      {/* Authenticated User Footer */}
      {profile && (
        <div className="p-3 border-t border-slate-200 dark:border-white/[0.08]">
          <div
            className={`flex items-center gap-2.5 rounded-xl px-2 py-2 ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <Link
              to={ROUTES.profile}
              onClick={() => {
                if (isMobile) onCloseMobile();
              }}
              className="flex items-center gap-2.5 min-w-0 flex-1"
              title={profile.email}
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-teal-500/20 border border-teal-500/30 text-teal-400 text-xs font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
              )}
              {(!collapsed || isMobile) && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {profile.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {profile.email}
                  </p>
                </div>
              )}
            </Link>

            {(!collapsed || isMobile) && (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#F97066] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0C1320] transition-[width] duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0C1320] border-r border-slate-200 dark:border-white/[0.08] h-full">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
