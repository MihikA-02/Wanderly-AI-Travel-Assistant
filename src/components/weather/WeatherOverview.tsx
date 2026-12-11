import React from 'react';
import { AlertTriangle, CheckCircle2, CloudRain } from 'lucide-react';
import { TripDay } from '../../types';
import { formatTemp } from '../../utils/formatters';

interface WeatherOverviewProps {
  days: TripDay[];
  tempUnit: 'C' | 'F';
}

export const WeatherOverview: React.FC<WeatherOverviewProps> = ({ days, tempUnit }) => {
  return (
    <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Forecast overview
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Day-wise weather conditions and outdoor exposure status.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/[0.08] text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-5 font-medium">Day</th>
              <th className="py-3 px-4 font-medium">Weather</th>
              <th className="py-3 px-4 font-medium text-right">Temperature</th>
              <th className="py-3 px-4 font-medium text-right">Rain Prob</th>
              <th className="py-3 px-4 font-medium text-right">Wind</th>
              <th className="py-3 px-5 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-sm">
            {days.map((day) => {
              const isAlert = day.weather.status === 'Alert';
              const isAdvisory = day.weather.status === 'Advisory';
              return (
                <tr key={day.dayNumber} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-white">
                    Day {day.dayNumber} ·{' '}
                    <span className="text-xs text-slate-500 dark:text-slate-400">{day.label}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200">
                    {day.weather.condition}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatTemp(day.weather.tempC, tempUnit)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {day.weather.rainProbability}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {day.weather.windSpeedKmh} km/h
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span
                      className={`inline-flex items-center justify-end gap-1.5 text-xs font-semibold ${
                        isAlert
                          ? 'text-[#F97066]'
                          : isAdvisory
                            ? 'text-amber-500'
                            : 'text-teal-600 dark:text-teal-400'
                      }`}
                    >
                      {isAlert ? (
                        <CloudRain className="w-3.5 h-3.5" />
                      ) : isAdvisory ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{day.weather.status}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
