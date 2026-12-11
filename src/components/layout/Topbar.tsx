import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { AppPage, Trip } from '../../types';

interface TopbarProps {
  currentPage: AppPage;
  trips: Trip[];
  activeTripId: string;
  onSelectTrip: (tripId: string) => void;
  onNavigate: (page: AppPage) => void;
  onOpenMobileMenu: () => void;
}

const PAGE_TITLES: Record<AppPage, string> = {
  landing: 'Wayfarer',
  overview: 'Workspace / Overview',
  trips: 'Workspace / My Trips',
  'create-trip': 'Workspace / AI Trip Planner',
  'trip-details': 'Workspace / Trip Itinerary',
  weather: 'Workspace / Weather Intelligence',
  budget: 'Workspace / Budget & Expenses',
  saved: 'Personal / Saved Places',
  settings: 'Personal / Settings',
};

export const Topbar: React.FC<TopbarProps> = ({
  currentPage,
  trips,
  activeTripId,
  onSelectTrip,
  onNavigate,
  onOpenMobileMenu,
}) => {
  return (
    <header className="h-16 shrink-0 border-b border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#0C1320]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
          {PAGE_TITLES[currentPage]}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {trips.length > 0 && currentPage !== 'create-trip' && (
          <label className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="sr-only">Active trip</span>
            <select
              value={activeTripId}
              onChange={(e) => onSelectTrip(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#131C2D] text-slate-800 dark:text-slate-100 text-xs font-medium px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.destination}, {t.country}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Trip</span>
        </button>
      </div>
    </header>
  );
};
