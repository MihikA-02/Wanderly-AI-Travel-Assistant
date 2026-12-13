import React, { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { AppPage, Expense, Trip, WorkspaceSettings } from '../types';
import { daysBetween, formatMoney } from '../utils/formatters';
import { TripCard } from '../components/dashboard/TripCard';

interface MyTripsProps {
  trips: Trip[];
  expenses: Expense[];
  settings: WorkspaceSettings;
  onSelectTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => Promise<void>;
  onNavigate: (page: AppPage, tripId?: string) => void;
}

export const MyTrips: React.FC<MyTripsProps> = ({
  trips,
  expenses,
  settings,
  onSelectTrip,
  onDeleteTrip,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  const filtered = trips.filter(
    (t) =>
      t.destination.toLowerCase().includes(query.toLowerCase()) ||
      t.country.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            My Trips
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your planned journeys, compare budgets, and jump into daily timelines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter destinations..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
          </div>

          <button
            type="button"
            onClick={() => onNavigate('create-trip')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Trip</span>
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((trip) => (
          <TripCard
            key={trip.id}
            trip={trip}
            expenses={expenses}
            tempUnit={settings.temperatureUnit}
            onViewTrip={(id) => {
              onSelectTrip(id);
              onNavigate('trip-details', id);
            }}
            onDeleteTrip={onDeleteTrip}
          />
        ))}
      </div>

      {/* Trip Comparison Table (Planned vs Actual across trips) */}
      {trips.length > 0 && (
        <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Trip budget comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare planned activity allocations against logged expenses across trips.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5 font-medium">Destination</th>
                  <th className="py-3 px-4 font-medium">Duration</th>
                  <th className="py-3 px-4 font-medium text-right">Budget Cap</th>
                  <th className="py-3 px-4 font-medium text-right">Planned Activities</th>
                  <th className="py-3 px-4 font-medium text-right">Actual Logged</th>
                  <th className="py-3 px-5 font-medium text-right">Weather Alerts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-sm">
                {trips.map((trip) => {
                  const planned = trip.days.reduce(
                    (s, d) => s + d.activities.reduce((a, act) => a + act.estimatedCost, 0),
                    0
                  );
                  const actual = expenses
                    .filter((e) => e.tripId === trip.id)
                    .reduce((s, e) => s + e.convertedAmount, 0);
                  const alerts = trip.days.filter((d) => d.weather.status !== 'Good').length;
                  return (
                    <tr
                      key={trip.id}
                      onClick={() => {
                        onSelectTrip(trip.id);
                        onNavigate('trip-details', trip.id);
                      }}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-white">
                        {trip.destination}, {trip.country}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 font-mono tabular-nums text-xs">
                        {daysBetween(trip.startDate, trip.endDate)} days
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatMoney(trip.totalBudget, trip.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-teal-600 dark:text-teal-400">
                        {formatMoney(planned, trip.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatMoney(actual, trip.currency)}
                      </td>
                      <td
                        className={`py-3.5 px-5 text-right font-mono tabular-nums ${
                          alerts > 0 ? 'text-[#F97066] font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {alerts > 0 ? `${alerts} day alert` : 'Nominal'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
