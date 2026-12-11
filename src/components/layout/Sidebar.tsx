import React from 'react';
import {
  Bookmark,
  CloudRain,
  Compass,
  LayoutDashboard,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  PlusSquare,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { AppPage } from '../../types';

interface SidebarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  alertCount: number;
}

const WORKSPACE_ITEMS: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'trips', label: 'My Trips', icon: MapPin },
  { id: 'create-trip', label: 'AI Trip Planner', icon: PlusSquare },
  { id: 'budget', label: 'Budget & Expenses', icon: Wallet },
  { id: 'weather', label: 'Weather Intelligence', icon: CloudRain },
];

const PERSONAL_ITEMS: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'saved', label: 'Saved Places', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  alertCount,
}) => {
  const isActive = (id: AppPage) => {
    if (id === 'trips' && currentPage === 'trip-details') return true;
    return currentPage === id;
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            onNavigate('landing');
            if (isMobile) onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-teal-400" />
          </span>
          {(!collapsed || isMobile) && (
            <span className="font-display font-bold tracking-tight text-base text-slate-900 dark:text-white whitespace-nowrap">
              WAYFARER
            </span>
          )}
        </button>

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
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              Workspace
            </p>
          )}
          <div className="space-y-1">
            {WORKSPACE_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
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
                  {(!collapsed || isMobile) && (
                    <span className="flex-1 text-left truncate">{item.label}</span>
                  )}
                  {(!collapsed || isMobile) && item.id === 'weather' && alertCount > 0 && (
                    <span className="font-mono text-xs font-semibold text-[#F97066] tabular-nums">
                      {alertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400">
              Personal
            </p>
          )}
          <div className="space-y-1">
            {PERSONAL_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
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
                </button>
              );
            })}
          </div>
        </div>
      </nav>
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
