import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Compass,
  Download,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { api, AttractionSearchResult } from '../services/api';
import {
  Activity,
  AppPage,
  ExpenseCategory,
  Trip,
  WorkspaceSettings,
} from '../types';
import { daysBetween, formatMoney, formatShortDate } from '../utils/formatters';
import { SafeImage } from '../components/common/SafeImage';
import { DayTabs } from '../components/itinerary/DayTabs';
import { WeatherCard } from '../components/itinerary/WeatherCard';
import { ActivityCard } from '../components/itinerary/ActivityCard';

interface TripDetailsProps {
  trip: Trip | undefined;
  settings: WorkspaceSettings;
  onTripUpdated: (trip: Trip) => void;
  onSavePlace: (activity: Activity, trip: Trip) => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const TripDetails: React.FC<TripDetailsProps> = ({
  trip,
  settings,
  onTripUpdated,
  onSavePlace,
  onNavigate,
  onToast,
}) => {
  const [selectedDay, setSelectedDay] = useState(1);
  const [regenerating, setRegenerating] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Edit Trip Modal
  const [editingTrip, setEditingTrip] = useState(false);
  const [tripBudgetInput, setTripBudgetInput] = useState(40000);
  const [tripDestInput, setTripDestInput] = useState('');

  // Add / Edit Activity Modal
  const [activityModal, setActivityModal] = useState<{
    mode: 'add' | 'edit';
    activity?: Activity;
  } | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formTime, setFormTime] = useState('10:00 AM');
  const [formCategory, setFormCategory] = useState<ExpenseCategory>('Activities');
  const [formSetting, setFormSetting] = useState<'Indoor' | 'Outdoor'>('Indoor');
  const [formDuration, setFormDuration] = useState(2);
  const [formCost, setFormCost] = useState(500);
  const [formDesc, setFormDesc] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formLocation, setFormLocation] = useState('');

  // Real Attraction Search Drawer
  const [showAttractionSearch, setShowAttractionSearch] = useState(false);
  const [attractionQuery, setAttractionQuery] = useState('');
  const [searchingAttractions, setSearchingAttractions] = useState(false);
  const [attractionResults, setAttractionResults] = useState<AttractionSearchResult[]>([]);

  useEffect(() => {
    setSelectedDay(1);
  }, [trip?.id]);

  if (!trip) {
    return (
      <div className="rounded-[20px] border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
        <Compass className="w-9 h-9 text-slate-400 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          No trip selected
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
          Create a new AI trip or select one from your workspace.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('create-trip')}
          className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm px-5 py-2.5"
        >
          Create Trip
        </button>
      </div>
    );
  }

  const activeDay = trip.days.find((d) => d.dayNumber === selectedDay) || trip.days[0];
  const totalDays = daysBetween(trip.startDate, trip.endDate);
  const totalPlanned = trip.days.reduce(
    (sum, d) => sum + d.activities.reduce((s, a) => s + a.estimatedCost, 0),
    0
  );

  const dayActivities = activeDay?.activities || [];
  const dailyPlanned = dayActivities.reduce((sum, a) => sum + a.estimatedCost, 0);
  const dailyBudgetShare = Math.round(trip.totalBudget / Math.max(1, totalDays));
  const dailyRemaining = dailyBudgetShare - dailyPlanned;
  const indoorCount = dayActivities.filter((a) => a.setting === 'Indoor').length;
  const outdoorCount = dayActivities.filter((a) => a.setting === 'Outdoor').length;

  const openAddActivityModal = () => {
    setFormTitle('');
    setFormTime('11:00 AM');
    setFormCategory('Activities');
    setFormSetting('Indoor');
    setFormDuration(2);
    setFormCost(600);
    setFormDesc('');
    setFormNotes('');
    setFormLocation(trip.destination);
    setActivityModal({ mode: 'add' });
  };

  const openEditActivityModal = (act: Activity) => {
    setFormTitle(act.title);
    setFormTime(act.timeSlot);
    setFormCategory(act.category);
    setFormSetting(act.setting);
    setFormDuration(act.durationHours);
    setFormCost(act.estimatedCost);
    setFormDesc(act.description);
    setFormNotes(act.notes || '');
    setFormLocation(act.locationName || trip.destination);
    setActivityModal({ mode: 'edit', activity: act });
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay || !formTitle.trim()) return;

    try {
      if (activityModal?.mode === 'edit' && activityModal.activity) {
        const updated = await api.updateActivity(trip.id, activeDay.dayNumber, activityModal.activity.id, {
          title: formTitle.trim(),
          timeSlot: formTime.trim(),
          category: formCategory,
          setting: formSetting,
          durationHours: Number(formDuration) || 1,
          estimatedCost: Math.max(0, Number(formCost) || 0),
          description: formDesc.trim(),
          notes: formNotes.trim(),
          locationName: formLocation.trim(),
        });
        onTripUpdated(updated);
        onToast('success', 'Activity updated', `${formTitle.trim()} saved to Day ${activeDay.dayNumber}.`);
      } else {
        const updated = await api.addActivity(trip.id, activeDay.dayNumber, {
          title: formTitle.trim(),
          timeSlot: formTime.trim(),
          category: formCategory,
          setting: formSetting,
          durationHours: Number(formDuration) || 1,
          estimatedCost: Math.max(0, Number(formCost) || 0),
          description: formDesc.trim() || `Planned visit in ${trip.destination}.`,
          notes: formNotes.trim(),
          locationName: formLocation.trim(),
        });
        onTripUpdated(updated);
        onToast('success', 'Activity added', `${formTitle.trim()} added to Day ${activeDay.dayNumber}.`);
      }
      setActivityModal(null);
    } catch (err) {
      onToast('error', 'Update failed', err instanceof Error ? err.message : 'Could not save activity.');
    }
  };

  const handleToggleComplete = async (activityId: string, completed: boolean) => {
    if (!activeDay) return;
    try {
      const updated = await api.updateActivity(trip.id, activeDay.dayNumber, activityId, { completed });
      onTripUpdated(updated);
    } catch {
      onToast('error', 'Update failed', 'Could not update completion status.');
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!activeDay) return;
    try {
      const updated = await api.deleteActivity(trip.id, activeDay.dayNumber, activityId);
      onTripUpdated(updated);
      onToast('success', 'Activity removed', `Updated Day ${activeDay.dayNumber} timeline.`);
    } catch {
      onToast('error', 'Delete failed', 'Could not remove activity.');
    }
  };

  const handleReplaceWithAI = async (act: Activity) => {
    if (!activeDay) return;
    setReplacingId(act.id);
    try {
      const updated = await api.generateAlternative(trip.id, activeDay.dayNumber, act.id);
      onTripUpdated(updated);
      onToast(
        'success',
        'AI alternatives ready',
        `Review replacement options for ${act.title} in Weather Intelligence.`
      );
      onNavigate('weather');
    } catch (err) {
      onToast(
        'error',
        'AI replacement failed',
        err instanceof Error ? err.message : 'Could not fetch alternatives.'
      );
    } finally {
      setReplacingId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!activeDay) return;
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= dayActivities.length) return;
    const copy = [...dayActivities];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    try {
      const updated = await api.reorderActivities(
        trip.id,
        activeDay.dayNumber,
        copy.map((a) => a.id)
      );
      onTripUpdated(updated);
    } catch {
      onToast('error', 'Reorder failed', 'Could not save activity order.');
    }
  };

  const handleDrop = async (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex || !activeDay) return;
    const copy = [...dayActivities];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setDragIndex(null);
    try {
      const updated = await api.reorderActivities(
        trip.id,
        activeDay.dayNumber,
        copy.map((a) => a.id)
      );
      onTripUpdated(updated);
    } catch {
      onToast('error', 'Reorder failed', 'Could not save drag-and-drop order.');
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const updated = await api.regenerateTrip(trip.id);
      onTripUpdated(updated);
      onToast('success', 'Itinerary regenerated', `Fresh schedule prepared for ${trip.destination}.`);
    } catch (err) {
      onToast(
        'error',
        'Regeneration failed',
        err instanceof Error ? err.message : 'Could not regenerate trip.'
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleSearchAttractions = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchingAttractions(true);
    try {
      const results = await api.searchAttractions({
        destination: trip.destination,
        country: trip.country,
        query: attractionQuery.trim() || undefined,
        currency: trip.currency,
      });
      setAttractionResults(results);
    } catch (err) {
      onToast(
        'error',
        'Attraction search failed',
        err instanceof Error ? err.message : 'Could not search attractions.'
      );
    } finally {
      setSearchingAttractions(false);
    }
  };

  const handleInsertAttraction = async (item: AttractionSearchResult) => {
    if (!activeDay) return;
    try {
      const updated = await api.addActivity(trip.id, activeDay.dayNumber, {
        timeSlot: '03:00 PM',
        title: item.title,
        description: item.description,
        category: item.category,
        setting: item.setting,
        durationHours: item.durationHours,
        estimatedCost: item.estimatedCost,
        locationName: item.locationName,
      });
      onTripUpdated(updated);
      onToast('success', 'Attraction added', `${item.title} added to Day ${activeDay.dayNumber}.`);
    } catch {
      onToast('error', 'Add failed', 'Could not insert attraction.');
    }
  };

  const handleSaveTripMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateTrip(trip.id, {
        destination: tripDestInput.trim() || trip.destination,
        totalBudget: Math.max(0, Number(tripBudgetInput) || trip.totalBudget),
      });
      onTripUpdated(updated);
      setEditingTrip(false);
      onToast('success', 'Trip updated', 'Destination details and budget saved.');
    } catch {
      onToast('error', 'Save failed', 'Could not update trip details.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Destination Overview Hero */}
      <section className="relative rounded-[20px] overflow-hidden border border-slate-200 dark:border-white/10">
        <div className="h-56 sm:h-64">
          <SafeImage
            src={trip.coverImage}
            alt={`${trip.destination}, ${trip.country}`}
            fallbackLabel={`${trip.destination}, ${trip.country}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080D16] via-[#080D16]/60 to-[#080D16]/20" />
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-400 mb-1">
              {trip.country} · {formatShortDate(trip.startDate)} – {formatShortDate(trip.endDate)} ·{' '}
              {totalDays} days
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
              {trip.destination}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 font-mono tabular-nums">
              Planned itinerary: {formatMoney(totalPlanned, trip.currency)} · Budget cap:{' '}
              {formatMoney(trip.totalBudget, trip.currency)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={() => {
                setTripDestInput(trip.destination);
                setTripBudgetInput(trip.totalBudget);
                setEditingTrip(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/45 backdrop-blur-md hover:bg-black/65 text-white text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Trip</span>
            </button>

            <button
              type="button"
              disabled={regenerating}
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/45 backdrop-blur-md hover:bg-black/65 text-white text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? 'Regenerating...' : 'Regenerate Itinerary'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* Horizontal Day Tabs */}
      <DayTabs days={trip.days} selectedDay={selectedDay} onSelectDay={setSelectedDay} />

      {/* Active Day Weather Card */}
      {activeDay && (
        <WeatherCard
          dayNumber={activeDay.dayNumber}
          label={activeDay.label}
          weather={activeDay.weather}
          tempUnit={settings.temperatureUnit}
          onOpenWeatherCenter={() => onNavigate('weather')}
        />
      )}

      {/* Timeline Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Day {String(activeDay?.dayNumber || 1).padStart(2, '0')} Timeline
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag cards or use arrows to reorder · Daily estimated cost:{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(dailyPlanned, trip.currency)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => setShowAttractionSearch((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] hover:border-teal-500/40 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-teal-500" />
            <span>Search Attractions</span>
          </button>

          <button
            type="button"
            onClick={openAddActivityModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-semibold px-4 py-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {/* Real Attraction Search Panel */}
      {showAttractionSearch && (
        <section className="rounded-[18px] border border-teal-500/30 bg-white dark:bg-[#111927] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Discover real attractions in {trip.destination}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Powered by Gemini · Insert directly into Day {activeDay?.dayNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAttractionSearch(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSearchAttractions} className="flex gap-2">
            <input
              type="text"
              value={attractionQuery}
              onChange={(e) => setAttractionQuery(e.target.value)}
              placeholder={`Search museums, markets, viewpoints in ${trip.destination}...`}
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={searchingAttractions}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2 whitespace-nowrap disabled:opacity-50"
            >
              {searchingAttractions && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Find Places</span>
            </button>
          </form>

          {attractionResults.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {attractionResults.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0C1320] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                      {item.setting} · {item.category} · {item.durationHours}h
                    </p>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                    <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatMoney(item.estimatedCost, trip.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInsertAttraction(item)}
                      className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                    >
                      + Add to Day {activeDay?.dayNumber}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Activity Timeline List */}
      <div className="space-y-3.5">
        {dayActivities.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-slate-300 dark:border-white/15 p-10 text-center">
            <Calendar className="w-7 h-7 text-slate-400 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No activities scheduled for Day {activeDay?.dayNumber}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Add a custom stop or search real attractions in {trip.destination}.
            </p>
            <button
              type="button"
              onClick={openAddActivityModal}
              className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
            >
              Add First Activity
            </button>
          </div>
        ) : (
          dayActivities.map((act, idx) => (
            <ActivityCard
              key={act.id}
              activity={act}
              currency={trip.currency}
              hasWeatherRisk={activeDay?.weather.status !== 'Good'}
              index={idx}
              total={dayActivities.length}
              onToggleComplete={handleToggleComplete}
              onEdit={openEditActivityModal}
              onDelete={handleDeleteActivity}
              onReplaceWithAI={handleReplaceWithAI}
              onSavePlace={(a) => onSavePlace(a, trip)}
              onMove={handleMove}
              onDragStart={(i) => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              replacingId={replacingId}
            />
          ))
        )}
      </div>

      {/* Day Summary Footer */}
      {activeDay && (
        <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-5 grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total activities</p>
            <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {dayActivities.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily planned spend</p>
            <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {formatMoney(dailyPlanned, trip.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Indoor / Outdoor</p>
            <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {indoorCount} / {outdoorCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Weather status</p>
            <p
              className={`text-sm font-semibold mt-1.5 ${
                activeDay.weather.status !== 'Good'
                  ? 'text-[#F97066]'
                  : 'text-teal-600 dark:text-teal-400'
              }`}
            >
              {activeDay.weather.status}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Remaining daily budget</p>
            <p
              className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                dailyRemaining < 0 ? 'text-[#F97066]' : 'text-teal-600 dark:text-teal-400'
              }`}
            >
              {formatMoney(dailyRemaining, trip.currency)}
            </p>
          </div>
        </section>
      )}

      {/* Edit Trip Modal */}
      {editingTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveTripMeta}
            className="w-full max-w-md rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Edit trip details
              </h3>
              <button
                type="button"
                onClick={() => setEditingTrip(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Destination name
              </span>
              <input
                type="text"
                value={tripDestInput}
                onChange={(e) => setTripDestInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Total trip budget ({trip.currency})
              </span>
              <input
                type="number"
                value={tripBudgetInput}
                onChange={(e) => setTripBudgetInput(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTrip(false)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Activity Modal */}
      {activityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveActivity}
            className="w-full max-w-lg rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {activityModal.mode === 'edit' ? 'Edit activity' : `Add activity to Day ${activeDay?.dayNumber}`}
              </h3>
              <button
                type="button"
                onClick={() => setActivityModal(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="sm:col-span-2 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Activity title
                </span>
                <input
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Time slot
                </span>
                <input
                  type="text"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  placeholder="09:00 AM"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Location
                </span>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Category
                </span>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as ExpenseCategory)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Activities">Activities</option>
                  <option value="Food">Food</option>
                  <option value="Transport">Transport</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Accommodation">Accommodation</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Setting
                </span>
                <select
                  value={formSetting}
                  onChange={(e) => setFormSetting(e.target.value as 'Indoor' | 'Outdoor')}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Indoor">Indoor</option>
                  <option value="Outdoor">Outdoor</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Duration (hours)
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={formDuration}
                  onChange={(e) => setFormDuration(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Estimated cost ({trip.currency})
                </span>
                <input
                  type="number"
                  min="0"
                  value={formCost}
                  onChange={(e) => setFormCost(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="sm:col-span-2 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Description
                </span>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="sm:col-span-2 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Personal notes
                </span>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Booking reference, dress code, or arrival tips..."
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActivityModal(null)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
              >
                {activityModal.mode === 'edit' ? 'Save Activity' : 'Add Activity'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
