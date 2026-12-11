import React from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { AlternativeSuggestion, CurrencyCode } from '../../types';
import { formatMoney } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';

interface ReplacementCardProps {
  suggestion: AlternativeSuggestion;
  currency: CurrencyCode;
  busy: boolean;
  askingAnother: boolean;
  onAccept: (suggestionId: string) => void;
  onReject: (suggestionId: string) => void;
  onAskAnother: (dayNumber: number, activityId: string) => void;
}

export const ReplacementCard: React.FC<ReplacementCardProps> = ({
  suggestion,
  currency,
  busy,
  askingAnother,
  onAccept,
  onReject,
  onAskAnother,
}) => {
  const diff = suggestion.costDifference;
  const diffText =
    diff === 0
      ? 'No cost change'
      : diff < 0
        ? `Saves ${formatMoney(Math.abs(diff), currency)}`
        : `+${formatMoney(diff, currency)} vs original`;

  return (
    <article className="rounded-[18px] border border-slate-200 dark:border-white/10 bg-white/85 dark:bg-[#131C2E]/80 backdrop-blur-md overflow-hidden flex flex-col justify-between">
      <div>
        {suggestion.imageUrl && (
          <div className="h-36">
            <SafeImage
              src={suggestion.imageUrl}
              alt={suggestion.title}
              fallbackLabel={suggestion.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                Day {suggestion.dayNumber} · {suggestion.setting} · {suggestion.category} ·{' '}
                {suggestion.durationHours}h
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {suggestion.title}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(suggestion.estimatedCost, currency)}
              </p>
              <p
                className={`font-mono text-[11px] tabular-nums ${
                  diff <= 0 ? 'text-teal-500' : 'text-amber-500'
                }`}
              >
                {diffText}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Replaces: <span className="font-medium text-slate-700 dark:text-slate-200">{suggestion.forActivityTitle}</span>
          </p>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {suggestion.description}
          </p>

          <div className="rounded-xl bg-teal-500/8 border border-teal-500/20 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <span className="font-semibold text-teal-600 dark:text-teal-400">Why recommended: </span>
            {suggestion.reason}
          </div>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAccept(suggestion.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-3.5 py-2 transition-colors disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Accept Replacement</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onReject(suggestion.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 hover:border-[#F97066]/40 hover:text-[#F97066] text-slate-600 dark:text-slate-300 text-xs font-semibold px-3 py-2 transition-colors disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reject</span>
          </button>
        </div>

        <button
          type="button"
          disabled={askingAnother || busy}
          onClick={() => onAskAnother(suggestion.dayNumber, suggestion.forActivityId)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline disabled:opacity-50"
        >
          {askingAnother ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>Ask AI for another</span>
        </button>
      </div>
    </article>
  );
};
