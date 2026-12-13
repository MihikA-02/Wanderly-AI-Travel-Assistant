import React from 'react';
import { Bookmark, Calendar, Compass, Plus, Receipt, Route } from 'lucide-react';
import { AppPage, Expense, Trip, WorkspaceSettings } from '../types';
import { daysUntil, formatMoney, formatTempShort } from '../utils/formatters';
import { StatCard } from '../components/dashboard/StatCard';
import { TripCard } from '../components/dashboard/TripCard';
import { AlertCard, SmartAlertItem } from '../components/dashboard/AlertCard';
import { useAuth } from '../context/AuthContext';

interface DashboardProps {
  trips: Trip[];
  expenses: Expense[];
  activeTrip: Trip | undefined;
  settings: WorkspaceSettings;
  onSelectTrip: (tripId: string) => void;
  onNavigate: (page: AppPage, tripId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  trips,
  expenses,
  activeTrip,
  settings,
  onSelectTrip,
  onNavigate,
}) => {
  const { profile } = useAuth();
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const upcomingCount = activeTrip ? daysUntil(activeTrip.startDate) : null;
  const activeTripExpenses = activeTrip
    ? expenses
        .filter((e) => e.tripId === activeTrip.id)
        .reduce((sum, e) => sum + e.convertedAmount, 0)
    : 0;

  const activeWeather = activeTrip?.days[0]?.weather;

  // Build real Smart Alerts from workspace state
  const smartAlerts: SmartAlertItem[] = [];

  for (const trip of trips) {
    const alertDays = trip.days.filter((d) => d.weather.status !== 'Good');
    if (alertDays.length > 0) {
      const firstAlertDay = alertDays[0];
      const outdoorAffected = firstAlertDay.activities.filter((a) => a.setting === 'Outdoor');
      smartAlerts.push({
        id: `alert-weather-${trip.id}`,
        kind: 'weather',
        title: `${firstAlertDay.weather.condition} forecast in ${trip.destination} (Day ${firstAlertDay.dayNumber})`,
        detail:
          outdoorAffected.length > 0
            ? `${outdoorAffected.length} outdoor activities may be affected. ${trip.suggestions.filter((s) => s.status === 'pending').length} AI indoor replacements ready.`
            : firstAlertDay.weather.warningMessage || 'Monitor forecast before outdoor transit.',
        actionLabel: 'Review weather plan',
        onAction: () => {
          onSelectTrip(trip.id);
          onNavigate('weather');
        },
      });
    }

    const tripSpent = expenses
      .filter((e) => e.tripId === trip.id)
      .reduce((sum, e) => sum + e.convertedAmount, 0);
    const ratio = trip.totalBudget > 0 ? tripSpent / trip.totalBudget : 0;
    if (ratio >= 0.75) {
      smartAlerts.push({
        id: `alert-budget-${trip.id}`,
        kind: 'budget',
        title: `${trip.destination} budget at ${Math.round(ratio * 100)}%`,
        detail: `${formatMoney(tripSpent, trip.currency)} spent of ${formatMoney(trip.totalBudget, trip.currency)} cap.`,
        actionLabel: 'Open budget ledger',
        onAction: () => {
          onSelectTrip(trip.id);
          onNavigate('budget');
        },
      });
    }

    const lightDay = trip.days.find((d) => d.activities.length < 2);
    if (lightDay) {
      smartAlerts.push({
        id: `alert-light-${trip.id}`,
        kind: 'itinerary',
        title: `Open schedule window in ${trip.destination} Day ${lightDay.dayNumber}`,
        detail: `Only ${lightDay.activities.length} planned activity on ${lightDay.label}. Add a curated attraction or dining stop.`,
        actionLabel: 'Fill itinerary slot',
        onAction: () => {
          onSelectTrip(trip.id);
          onNavigate('trip-details', trip.id);
        },
      });
    }
  }

  smartAlerts.push({
    id: 'alert-currency-usd',
    kind: 'currency',
    title: 'Multi-currency rate snapshot active',
    detail: `Reference rate locked at 1 USD = ₹85 for international expense logging in ${settings.homeCurrency}.`,
    actionLabel: 'Log an expense',
    onAction: () => onNavigate('budget'),
  });

  return (
    <div className="space-y-8">
      {/* A. Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{todayLabel}</span>
            {activeTrip && upcomingCount !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-teal-600 dark:text-teal-400 font-medium">
                  Next departure: {activeTrip.destination} in {Math.max(0, upcomingCount)} days
                </span>
              </>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {profile?.firstName
              ? `Welcome back, ${profile.firstName} — ready for your next adventure?`
              : 'Good morning, ready for your next adventure?'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm px-5 py-2.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Quick Create Trip</span>
        </button>
      </section>

      {/* B. Statistics Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          value={String(trips.length).padStart(2, '0')}
          label="Total Trips"
          subtitle="Planned journeys"
          onClick={() => onNavigate('trips')}
        />
        <StatCard
          value={
            activeTrip
              ? formatMoney(activeTrip.totalBudget, activeTrip.currency, true)
              : formatMoney(0, settings.homeCurrency)
          }
          label="Trip Budget"
          subtitle={activeTrip ? `${activeTrip.destination} allocation` : 'No active trip'}
          accent="teal"
          onClick={() => onNavigate('budget')}
        />
        <StatCard
          value={activeWeather ? formatTempShort(activeWeather.tempC, settings.temperatureUnit) : '—'}
          label="Weather"
          subtitle={
            activeWeather
              ? `${activeTrip?.destination} · ${activeWeather.condition}`
              : 'Destination forecast'
          }
          accent={activeWeather && activeWeather.status !== 'Good' ? 'coral' : 'neutral'}
          onClick={() => onNavigate('weather')}
        />
        <StatCard
          value={
            activeTrip
              ? formatMoney(activeTripExpenses, activeTrip.currency, true)
              : formatMoney(0, settings.homeCurrency)
          }
          label="Spent"
          subtitle="Actual expenditure"
          onClick={() => onNavigate('budget')}
        />
      </section>

      {/* E. Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 px-4 py-3 text-left transition-colors"
        >
          <Compass className="w-4 h-4 text-teal-500 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
            Create a trip
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 px-4 py-3 text-left transition-colors"
        >
          <Receipt className="w-4 h-4 text-teal-500 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
            Add expense
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('saved')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 px-4 py-3 text-left transition-colors"
        >
          <Bookmark className="w-4 h-4 text-teal-500 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
            Explore saved places
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trip-details')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 px-4 py-3 text-left transition-colors"
        >
          <Route className="w-4 h-4 text-teal-500 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
            View current itinerary
          </span>
        </button>
      </section>

      {/* C. Upcoming Trips & D. Smart Alerts */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Upcoming trips
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('trips')}
              className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
            >
              View all trips
            </button>
          </div>

          {trips.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-slate-300 dark:border-white/15 p-10 text-center">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No trips planned yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                Start the AI Trip Planner to build your first weather-adaptive itinerary.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('create-trip')}
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
              >
                Create First Trip
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-5">
              {trips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  expenses={expenses}
                  tempUnit={settings.temperatureUnit}
                  onViewTrip={(id) => {
                    onSelectTrip(id);
                    onNavigate('trip-details', id);
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Smart alerts
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {smartAlerts.length} active
            </span>
          </div>

          <div className="space-y-3">
            {smartAlerts.slice(0, 4).map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
