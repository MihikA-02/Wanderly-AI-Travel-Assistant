import React from 'react';
import { AlertTriangle, ArrowRight, CloudRain, Coins, Compass } from 'lucide-react';

export interface SmartAlertItem {
  id: string;
  kind: 'weather' | 'budget' | 'itinerary' | 'currency';
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
}

interface AlertCardProps {
  alert: SmartAlertItem;
}

export const AlertCard: React.FC<AlertCardProps> = ({ alert }) => {
  const Icon =
    alert.kind === 'weather'
      ? CloudRain
      : alert.kind === 'budget'
        ? AlertTriangle
        : alert.kind === 'currency'
          ? Coins
          : Compass;

  const isCoral = alert.kind === 'weather' || alert.kind === 'budget';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#131C2E]/75 backdrop-blur-md p-4 transition-colors hover:border-teal-500/40">
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
            isCoral
              ? 'bg-[#F97066]/15 text-[#F97066]'
              : 'bg-teal-500/15 text-teal-500 dark:text-teal-400'
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
            {alert.title}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            {alert.detail}
          </p>
          <button
            type="button"
            onClick={alert.onAction}
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
          >
            <span>{alert.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
