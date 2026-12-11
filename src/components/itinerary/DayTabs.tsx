import React from 'react';
import { CloudRain, Sun } from 'lucide-react';
import { TripDay } from '../../types';

interface DayTabsProps {
  days: TripDay[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
}

export const DayTabs: React.FC<DayTabsProps> = ({ days, selectedDay, onSelectDay }) => {
  return (
    <div
      role="tablist"
      aria-label="Itinerary days"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {days.map((day) => {
        const active = day.dayNumber === selectedDay;
        const hasAlert = day.weather.status !== 'Good';
        return (
          <button
            key={day.dayNumber}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onSelectDay(day.dayNumber)}
            className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors shrink-0 ${
              active
                ? 'border-teal-500 bg-teal-500/12 text-slate-900 dark:text-white'
                : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
            }`}
          >
            <div>
              <p
                className={`font-mono text-[11px] font-semibold uppercase tracking-wider tabular-nums ${
                  active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                }`}
              >
                DAY {String(day.dayNumber).padStart(2, '0')}
              </p>
              <p className="text-sm font-semibold whitespace-nowrap">{day.label}</p>
            </div>
            {hasAlert ? (
              <CloudRain className="w-4 h-4 text-[#F97066] shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-teal-500/70 shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );
};
