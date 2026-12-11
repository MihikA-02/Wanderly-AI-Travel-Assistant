import React from 'react';
import { AlertTriangle, CloudRain, Droplets, Sun, Wind } from 'lucide-react';
import { DayWeather } from '../../types';
import { formatTemp } from '../../utils/formatters';

interface WeatherCardProps {
  dayNumber: number;
  label: string;
  weather: DayWeather;
  tempUnit: 'C' | 'F';
  onOpenWeatherCenter: () => void;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  dayNumber,
  label,
  weather,
  tempUnit,
  onOpenWeatherCenter,
}) => {
  const isAlert = weather.status !== 'Good';

  return (
    <div
      className={`rounded-[18px] border p-5 transition-colors ${
        isAlert
          ? 'border-[#F97066]/35 bg-[#F97066]/10 backdrop-blur-md'
          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isAlert
                ? 'bg-[#F97066]/20 text-[#F97066]'
                : 'bg-teal-500/15 text-teal-500 dark:text-teal-400'
            }`}
          >
            {isAlert ? <CloudRain className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Day {dayNumber} Forecast</span>
              <span aria-hidden="true">·</span>
              <span>{label}</span>
              <span aria-hidden="true">·</span>
              <span className={isAlert ? 'text-[#F97066] font-semibold' : 'text-teal-500 font-medium'}>
                {weather.status}
              </span>
            </div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {formatTemp(weather.tempC, tempUnit)} · {weather.condition}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-teal-500" />
            <span>{weather.rainProbability}% rain</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-slate-400" />
            <span>{weather.windSpeedKmh} km/h</span>
          </div>
        </div>
      </div>

      {isAlert && (
        <div className="mt-4 pt-3.5 border-t border-[#F97066]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
            <AlertTriangle className="w-4 h-4 text-[#F97066] shrink-0 mt-0.5" />
            <span>
              {weather.warningMessage ||
                'Adverse weather forecast may affect outdoor itinerary activities.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenWeatherCenter}
            className="rounded-xl bg-[#F97066] hover:bg-[#fb847b] text-slate-950 font-semibold text-xs px-3.5 py-2 whitespace-nowrap shrink-0 transition-colors"
          >
            View AI Replacements
          </button>
        </div>
      )}
    </div>
  );
};
