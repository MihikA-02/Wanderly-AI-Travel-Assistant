import React from 'react';
import { ArrowUpRight, CloudRain, Sun, Trash2 } from 'lucide-react';
import { Expense, Trip } from '../../types';
import {
  daysBetween,
  daysUntil,
  formatMoney,
  formatShortDate,
  formatTempShort,
} from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';

interface TripCardProps {
  trip: Trip;
  expenses: Expense[];
  tempUnit: 'C' | 'F';
  onViewTrip: (tripId: string) => void;
  onDeleteTrip?: (tripId: string) => void;
}

export const TripCard: React.FC<TripCardProps> = ({
  trip,
  expenses,
  tempUnit,
  onViewTrip,
  onDeleteTrip,
}) => {
  const totalDays = daysBetween(trip.startDate, trip.endDate);
  const remaining = daysUntil(trip.startDate);
  const actualSpent = expenses
    .filter((e) => e.tripId === trip.id)
    .reduce((sum, e) => sum + e.convertedAmount, 0);
  const pct = trip.totalBudget > 0 ? Math.min(100, Math.round((actualSpent / trip.totalBudget) * 100)) : 0;

  const hasWeatherAlert = trip.days.some((d) => d.weather.status !== 'Good');
  const firstWeather = trip.days[0]?.weather;

  return (
    <article className="group rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] hover:border-teal-500/40 dark:hover:border-white/20 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 flex flex-col">
      <div className="relative h-44 overflow-hidden">
        <SafeImage
          src={trip.coverImage}
          alt={`${trip.destination}, ${trip.country}`}
          fallbackLabel={`${trip.destination}, ${trip.country}`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080D16]/85 via-[#080D16]/25 to-transparent" />
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-white leading-tight">
              {trip.destination}
            </h3>
            <p className="text-xs text-slate-300">
              {trip.country} · {formatShortDate(trip.startDate)} – {formatShortDate(trip.endDate)}
            </p>
          </div>
          {firstWeather && (
            <div className="flex items-center gap-1.5 text-xs font-mono text-white bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-lg">
              {hasWeatherAlert ? (
                <CloudRain className="w-3.5 h-3.5 text-[#F97066]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-teal-400" />
              )}
              <span className="tabular-nums">{formatTempShort(firstWeather.tempC, tempUnit)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {totalDays} days ·{' '}
              {remaining > 0
                ? `${remaining} days away`
                : remaining === 0
                  ? 'Starts today'
                  : 'In progress'}
            </span>
            <span className={hasWeatherAlert ? 'text-[#F97066] font-medium' : 'text-teal-500 font-medium'}>
              {hasWeatherAlert ? 'Weather attention' : 'Weather nominal'}
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 dark:text-slate-400">Budget utilized</span>
              <span className="font-mono font-medium text-slate-900 dark:text-slate-200 tabular-nums">
                {formatMoney(actualSpent, trip.currency, true)} /{' '}
                {formatMoney(trip.totalBudget, trip.currency, true)} ({pct}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pct >= 85 ? 'bg-[#F97066]' : 'bg-teal-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => onViewTrip(trip.id)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white/[0.07] hover:bg-teal-500 hover:text-slate-950 text-white text-xs font-semibold py-2.5 px-3 transition-colors"
          >
            <span>View Trip</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          {onDeleteTrip && (
            <button
              type="button"
              onClick={() => onDeleteTrip(trip.id)}
              aria-label={`Delete ${trip.destination} trip`}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/[0.08] text-slate-400 hover:text-[#F97066] hover:border-[#F97066]/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
