import React, { useState } from 'react';
import { CheckCheck, CloudRain, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { AppPage, Trip, WorkspaceSettings } from '../types';
import { WeatherOverview } from '../components/weather/WeatherOverview';
import { ReplacementCard } from '../components/weather/ReplacementCard';

interface WeatherIntelligenceProps {
  trip: Trip | undefined;
  settings: WorkspaceSettings;
  onTripUpdated: (trip: Trip) => void;
  onNavigate: (page: AppPage) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const WeatherIntelligence: React.FC<WeatherIntelligenceProps> = ({
  trip,
  settings,
  onTripUpdated,
  onNavigate,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [askingKey, setAskingKey] = useState<string | null>(null);

  if (!trip) {
    return (
      <div className="rounded-[20px] border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
        <CloudRain className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Select or create a trip to monitor weather
        </p>
        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="mt-4 rounded-xl bg-teal-500 text-slate-950 font-semibold text-xs px-4 py-2"
        >
          Create Trip
        </button>
      </div>
    );
  }

  const disruptedDays = trip.days.filter((d) => d.weather.status !== 'Good');
  const pendingSuggestions = trip.suggestions.filter((s) => s.status === 'pending');

  const handleAccept = async (suggestionId: string) => {
    setBusy(true);
    try {
      const { trip: updated, updatedDays } = await api.replanTrip(trip.id, {
        action: 'accept',
        suggestionId,
      });
      onTripUpdated(updated);
      const dayLabel = updatedDays.length ? `Day ${updatedDays.join(', ')}` : 'Your';
      onToast(
        'success',
        `${dayLabel} itinerary updated`,
        `Your ${dayLabel} itinerary has been updated successfully.`
      );
    } catch (err) {
      onToast(
        'error',
        'Replanning failed',
        err instanceof Error ? err.message : 'Transaction did not complete.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptAll = async () => {
    setBusy(true);
    try {
      const { trip: updated, updatedDays } = await api.replanTrip(trip.id, {
        action: 'accept-all',
      });
      onTripUpdated(updated);
      const dayLabel = updatedDays.length ? `Day ${updatedDays.join(', ')}` : 'Trip';
      onToast(
        'success',
        'All weather swaps applied',
        `Your ${dayLabel} itinerary and budget have been updated successfully.`
      );
    } catch (err) {
      onToast(
        'error',
        'Batch update failed',
        err instanceof Error ? err.message : 'Transaction did not complete.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (suggestionId: string) => {
    setBusy(true);
    try {
      const { trip: updated } = await api.replanTrip(trip.id, {
        action: 'reject',
        suggestionId,
      });
      onTripUpdated(updated);
      onToast('warning', 'Suggestion dismissed', 'Original scheduled activity kept.');
    } catch {
      onToast('error', 'Action failed', 'Could not dismiss suggestion.');
    } finally {
      setBusy(false);
    }
  };

  const handleAskAnother = async (dayNumber: number, activityId: string) => {
    const key = `${dayNumber}-${activityId}`;
    setAskingKey(key);
    try {
      const updated = await api.generateAlternative(trip.id, dayNumber, activityId);
      onTripUpdated(updated);
      onToast('success', 'New AI alternatives generated', 'Review the updated indoor venues below.');
    } catch (err) {
      onToast(
        'error',
        'AI request failed',
        err instanceof Error ? err.message : 'Could not fetch new alternatives.'
      );
    } finally {
      setAskingKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Weather Intelligence Center · {trip.destination}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor destination forecasts, inspect affected outdoor plans, and approve indoor swaps.
          </p>
        </div>

        {pendingSuggestions.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={handleAcceptAll}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4" />
            )}
            <span>Accept All Suggested Changes ({pendingSuggestions.length})</span>
          </button>
        )}
      </div>

      {/* A. Forecast Overview Grid */}
      <WeatherOverview days={trip.days} tempUnit={settings.temperatureUnit} />

      {/* B. Intelligent Weather Alerts */}
      {disruptedDays.length === 0 ? (
        <section className="rounded-[18px] border border-teal-500/25 bg-teal-500/8 p-6 flex items-center gap-4">
          <ShieldCheck className="w-6 h-6 text-teal-500 shrink-0" />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              All itinerary days clear
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              No heavy rain or severe wind alerts detected for {trip.destination}. All outdoor
              activities remain nominal.
            </p>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          {disruptedDays.map((day) => {
            const outdoorAffected = day.activities.filter((a) => a.setting === 'Outdoor');
            return (
              <div
                key={day.dayNumber}
                className="rounded-[18px] border border-[#F97066]/35 bg-[#F97066]/10 backdrop-blur-md p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#F97066]">
                    <CloudRain className="w-5 h-5" />
                    <h2 className="font-display text-base font-bold">
                      Weather disruption detected · Day {day.dayNumber} ({day.label})
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#F97066] tabular-nums">
                    {day.weather.condition} · {day.weather.rainProbability}% rain ·{' '}
                    {day.weather.windSpeedKmh} km/h
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  {day.weather.warningMessage ||
                    `${day.weather.condition} forecast may impact open-air stops.`}
                </p>

                {outdoorAffected.length > 0 ? (
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Affected outdoor activities ({outdoorAffected.length})
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {outdoorAffected.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center gap-3 rounded-xl border border-[#F97066]/25 bg-white/60 dark:bg-[#0C1320]/70 px-3.5 py-2 text-xs"
                        >
                          <span className="font-mono text-slate-500 dark:text-slate-400">
                            {act.timeSlot}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {act.title}
                          </span>
                          <button
                            type="button"
                            disabled={askingKey === `${day.dayNumber}-${act.id}`}
                            onClick={() => handleAskAnother(day.dayNumber, act.id)}
                            className="text-teal-600 dark:text-teal-400 font-semibold hover:underline"
                          >
                            {askingKey === `${day.dayNumber}-${act.id}`
                              ? 'Generating...'
                              : 'Generate indoor swap'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                    All Day {day.dayNumber} activities are already sheltered indoors.
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* C & D. Alternative Activity Suggestions & Approval Interface */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Suggested indoor replacements
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Approving a replacement updates both your Day itinerary and planned budget transactionally.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('trip-details')}
            className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
          >
            Open Itinerary Timeline
          </button>
        </div>

        {pendingSuggestions.length === 0 ? (
          <div className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-8 text-center">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No pending weather replacements
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your itinerary is up to date. You can request indoor alternatives for any outdoor
              activity above or directly from the Itinerary Timeline.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {pendingSuggestions.map((sug) => (
              <ReplacementCard
                key={sug.id}
                suggestion={sug}
                currency={trip.currency}
                busy={busy}
                askingAnother={askingKey === `${sug.dayNumber}-${sug.forActivityId}`}
                onAccept={handleAccept}
                onReject={handleReject}
                onAskAnother={handleAskAnother}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
