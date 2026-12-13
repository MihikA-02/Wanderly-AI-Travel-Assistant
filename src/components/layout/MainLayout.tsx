import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CloudRain, LayoutDashboard, MapPin, PlusSquare, Wallet } from 'lucide-react';
import { Trip } from '../../types';
import { ROUTES, tripDetailsPath } from '../../utils/routes';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface MainLayoutProps {
  trips: Trip[];
  activeTripId: string;
  onSelectTrip: (tripId: string) => void;
  alertCount: number;
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  trips,
  activeTripId,
  onSelectTrip,
  alertCount,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const itineraryPath = activeTripId ? tripDetailsPath(activeTripId) : ROUTES.trips;

  const mobileTabs = [
    { to: ROUTES.dashboard, label: 'Dashboard', icon: LayoutDashboard, matchPrefix: '' },
    { to: itineraryPath, label: 'Itinerary', icon: MapPin, matchPrefix: '/trips' },
    { to: ROUTES.plan, label: 'Plan', icon: PlusSquare, matchPrefix: '' },
    { to: ROUTES.weather, label: 'Weather', icon: CloudRain, matchPrefix: '' },
    { to: ROUTES.budget, label: 'Budget', icon: Wallet, matchPrefix: '' },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#080D16] text-slate-900 dark:text-[#F1F5F9]">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        alertCount={alertCount}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Topbar
          trips={trips}
          activeTripId={activeTripId}
          onSelectTrip={onSelectTrip}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          <div className="max-w-[1320px] mx-auto">{children}</div>
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#0C1320]/95 backdrop-blur-md flex items-center justify-around px-2 no-print"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.matchPrefix
            ? pathname === tab.to || pathname.startsWith(`${tab.matchPrefix}/`)
            : pathname === tab.to;
          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                active
                  ? 'text-teal-500 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
