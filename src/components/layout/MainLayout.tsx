import React, { useState } from 'react';
import { CloudRain, LayoutDashboard, MapPin, PlusSquare, Wallet } from 'lucide-react';
import { AppPage, Trip } from '../../types';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface MainLayoutProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  trips: Trip[];
  activeTripId: string;
  onSelectTrip: (tripId: string) => void;
  alertCount: number;
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  currentPage,
  onNavigate,
  trips,
  activeTripId,
  onSelectTrip,
  alertCount,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const mobileTabs: Array<{ id: AppPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'trip-details', label: 'Itinerary', icon: MapPin },
    { id: 'create-trip', label: 'Plan', icon: PlusSquare },
    { id: 'weather', label: 'Weather', icon: CloudRain },
    { id: 'budget', label: 'Budget', icon: Wallet },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#080D16] text-slate-900 dark:text-[#F1F5F9]">
      <Sidebar
        currentPage={currentPage}
        onNavigate={onNavigate}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        alertCount={alertCount}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Topbar
          currentPage={currentPage}
          trips={trips}
          activeTripId={activeTripId}
          onSelectTrip={onSelectTrip}
          onNavigate={onNavigate}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          <div className="max-w-[1320px] mx-auto">{children}</div>
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation (within 15% mobile height cap) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#0C1320]/95 backdrop-blur-md flex items-center justify-around px-2 no-print"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            currentPage === tab.id || (tab.id === 'trip-details' && currentPage === 'trips');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                active
                  ? 'text-teal-500 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
