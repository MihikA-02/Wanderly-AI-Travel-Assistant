import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Menu, Plus } from 'lucide-react';
import { Trip } from '../../types';
import { getRouteMeta, ROUTES, tripDetailsPath } from '../../utils/routes';

interface TopbarProps {
  trips: Trip[];
  activeTripId: string;
  onSelectTrip: (tripId: string) => void;
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  trips,
  activeTripId,
  onSelectTrip,
  onOpenMobileMenu,
}) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const activeTrip = trips.find((t) => t.id === activeTripId) || trips[0];
  const { breadcrumbs, backTo, backLabel } = getRouteMeta(pathname, activeTrip);
  const isPlanPage = pathname === ROUTES.plan;

  const handleTripSelect = (nextId: string) => {
    onSelectTrip(nextId);
    if (pathname.startsWith('/trips/')) {
      navigate(tripDetailsPath(nextId));
    }
  };

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#0C1320]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
        >
          <Menu className="w-5 h-5" />
        </button>

        {backTo && (
          <Link
            to={backTo}
            aria-label={`Back to ${backLabel || 'previous page'}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{backLabel}</span>
          </Link>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                )}
                {crumb.to && !isLast ? (
                  <Link
                    to={crumb.to}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    className={`truncate ${
                      isLast
                        ? 'font-semibold text-slate-800 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {trips.length > 0 && !isPlanPage && (
          <label className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="sr-only">Active trip</span>
            <select
              value={activeTripId}
              onChange={(e) => handleTripSelect(e.target.value)}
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

        {!isPlanPage && (
          <Link
            to={ROUTES.plan}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Trip</span>
          </Link>
        )}
      </div>
    </header>
  );
};
