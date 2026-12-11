import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckCircle2,
  Circle,
  Edit3,
  GripVertical,
  RefreshCw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Activity, CurrencyCode } from '../../types';
import { formatMoney } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';

interface ActivityCardProps {
  activity: Activity;
  currency: CurrencyCode;
  hasWeatherRisk: boolean;
  index: number;
  total: number;
  onToggleComplete: (id: string, completed: boolean) => void;
  onEdit: (activity: Activity) => void;
  onDelete: (id: string) => void;
  onReplaceWithAI: (activity: Activity) => void;
  onSavePlace: (activity: Activity) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
  replacingId: string | null;
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  currency,
  hasWeatherRisk,
  index,
  total,
  onToggleComplete,
  onEdit,
  onDelete,
  onReplaceWithAI,
  onSavePlace,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  replacingId,
}) => {
  const [expanded, setExpanded] = useState(false);
  const weatherWarn = hasWeatherRisk && activity.setting === 'Outdoor';

  return (
    <article
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      className={`group rounded-[18px] border bg-white dark:bg-[#111927] p-4 sm:p-5 transition-all duration-150 ${
        weatherWarn
          ? 'border-[#F97066]/45'
          : activity.completed
            ? 'border-teal-500/30 opacity-85'
            : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        {/* Time & Drag Handle */}
        <div className="flex items-center sm:flex-col sm:items-start justify-between sm:w-28 shrink-0 gap-2">
          <div className="flex items-center gap-1.5">
            <span
              title="Drag to reorder"
              className="cursor-grab text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hidden sm:inline-flex"
            >
              <GripVertical className="w-4 h-4" />
            </span>
            <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {activity.timeSlot}
            </span>
          </div>
          <span
            className={`text-xs font-medium ${
              weatherWarn
                ? 'text-[#F97066]'
                : activity.setting === 'Indoor'
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {activity.setting}
            {weatherWarn ? ' · Rain risk' : ''}
          </span>
        </div>

        {/* Optional Thumbnail */}
        {activity.imageUrl && (
          <div className="w-full sm:w-28 h-28 sm:h-20 rounded-xl overflow-hidden shrink-0">
            <SafeImage
              src={activity.imageUrl}
              alt={activity.title}
              fallbackLabel={activity.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Main Body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleComplete(activity.id, !activity.completed)}
                  aria-label={activity.completed ? 'Mark incomplete' : 'Mark completed'}
                  className="text-slate-400 hover:text-teal-500 transition-colors shrink-0"
                >
                  {activity.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-500" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  className="text-left focus-visible:outline-none"
                >
                  <h3
                    className={`font-display text-base font-bold leading-snug ${
                      activity.completed
                        ? 'line-through text-slate-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {activity.title}
                  </h3>
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {activity.category} · {activity.durationHours} hours
                {activity.locationName ? ` · ${activity.locationName}` : ''}
              </p>

              {activity.replacedFromTitle && (
                <p className="text-xs text-teal-600 dark:text-teal-400 mt-1">
                  Adapted from {activity.replacedFromTitle}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatMoney(activity.estimatedCost, currency)}
              </p>
              <p className="text-[11px] text-slate-400">estimated</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
            {activity.description}
          </p>

          {(expanded || activity.notes) && activity.notes && (
            <div className="mt-2.5 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-white/[0.03] rounded-xl px-3 py-2">
              <StickyNote className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
              <span>{activity.notes}</span>
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(activity)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                disabled={replacingId === activity.id}
                onClick={() => onReplaceWithAI(activity)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${replacingId === activity.id ? 'animate-spin' : ''}`}
                />
                <span>{replacingId === activity.id ? 'Finding...' : 'AI Replace'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSavePlace(activity)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(activity.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-[#F97066] hover:bg-[#F97066]/10 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
                aria-label="Move activity up"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={() => onMove(index, 1)}
                aria-label="Move activity down"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
