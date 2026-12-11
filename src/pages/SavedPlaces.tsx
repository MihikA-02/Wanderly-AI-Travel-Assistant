import React, { useState } from 'react';
import { Bookmark, Plus, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { CurrencyCode, ExpenseCategory, SavedPlace, Trip } from '../types';
import { formatMoney } from '../utils/formatters';
import { SafeImage } from '../components/common/SafeImage';

interface SavedPlacesProps {
  savedPlaces: SavedPlace[];
  trips: Trip[];
  defaultCurrency: CurrencyCode;
  onPlaceCreated: (place: SavedPlace) => void;
  onPlaceDeleted: (id: string) => void;
  onTripUpdated: (trip: Trip) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const SavedPlaces: React.FC<SavedPlacesProps> = ({
  savedPlaces,
  trips,
  defaultCurrency,
  onPlaceCreated,
  onPlaceDeleted,
  onTripUpdated,
  onToast,
}) => {
  const [filterCat, setFilterCat] = useState<'All' | ExpenseCategory>('All');
  const [addingModal, setAddingModal] = useState(false);
  const [assignModal, setAssignModal] = useState<SavedPlace | null>(null);
  const [targetTripId, setTargetTripId] = useState(trips[0]?.id || '');
  const [targetDay, setTargetDay] = useState(1);

  // Add place form
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Activities');
  const [setting, setSetting] = useState<'Indoor' | 'Outdoor'>('Outdoor');
  const [estimatedCost, setEstimatedCost] = useState(800);
  const [durationHours, setDurationHours] = useState(2);
  const [description, setDescription] = useState('');

  const filtered =
    filterCat === 'All' ? savedPlaces : savedPlaces.filter((p) => p.category === filterCat);

  const selectedTargetTrip = trips.find((t) => t.id === targetTripId) || trips[0];

  const handleCreatePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !destination.trim()) return;
    try {
      const created = await api.createSavedPlace({
        title: title.trim(),
        destination: destination.trim(),
        country: country.trim() || 'International',
        category,
        setting,
        estimatedCost: Math.max(0, Number(estimatedCost) || 0),
        currency: defaultCurrency,
        durationHours: Number(durationHours) || 2,
        description: description.trim() || `Saved attraction in ${destination.trim()}.`,
      });
      onPlaceCreated(created);
      setAddingModal(false);
      setTitle('');
      setDestination('');
      setCountry('');
      setDescription('');
      onToast('success', 'Place saved', `${created.title} added to your wishlist.`);
    } catch {
      onToast('error', 'Save failed', 'Could not save place.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteSavedPlace(id);
      onPlaceDeleted(id);
      onToast('success', 'Removed', 'Place removed from saved list.');
    } catch {
      onToast('error', 'Delete failed', 'Could not remove saved place.');
    }
  };

  const handleAddToItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModal || !selectedTargetTrip) return;
    try {
      const updated = await api.addActivity(selectedTargetTrip.id, targetDay, {
        timeSlot: '02:30 PM',
        title: assignModal.title,
        description: assignModal.description,
        category: assignModal.category,
        setting: assignModal.setting,
        durationHours: assignModal.durationHours,
        estimatedCost: assignModal.estimatedCost,
        locationName: assignModal.destination,
        imageUrl: assignModal.imageUrl,
      });
      onTripUpdated(updated);
      setAssignModal(null);
      onToast(
        'success',
        'Added to itinerary',
        `${assignModal.title} added to ${selectedTargetTrip.destination} Day ${targetDay}.`
      );
    } catch {
      onToast('error', 'Assignment failed', 'Could not add saved place to itinerary.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Saved Places
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Curate attractions for future journeys and drop them into any existing itinerary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddingModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Save New Place</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', 'Activities', 'Food', 'Shopping', 'Transport'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              filterCat === cat
                ? 'bg-teal-500 text-slate-950'
                : 'bg-white dark:bg-[#111927] border border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-slate-300 dark:border-white/15 p-12 text-center">
          <Bookmark className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No saved places in this category
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((place) => (
            <article
              key={place.id}
              className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-40">
                  <SafeImage
                    src={place.imageUrl}
                    alt={place.title}
                    fallbackLabel={`${place.destination}, ${place.country}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                    {place.destination}, {place.country} · {place.setting} · {place.category}
                  </p>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {place.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {place.description}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(place.estimatedCost, place.currency)} · {place.durationHours}h
                </span>

                <div className="flex items-center gap-2">
                  {trips.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetTripId(trips[0].id);
                        setTargetDay(1);
                        setAssignModal(place);
                      }}
                      className="rounded-lg bg-teal-500/12 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 font-semibold text-xs px-2.5 py-1.5 transition-colors"
                    >
                      Add to Trip
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(place.id)}
                    aria-label={`Remove ${place.title}`}
                    className="p-1.5 text-slate-400 hover:text-[#F97066]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add Custom Place Modal */}
      {addingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreatePlace}
            className="w-full max-w-md rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Save new place
              </h3>
              <button type="button" onClick={() => setAddingModal(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              type="text"
              placeholder="Attraction name"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="text"
                placeholder="City"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
              <input
                type="text"
                placeholder="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Activities">Activities</option>
                <option value="Food">Food</option>
                <option value="Shopping">Shopping</option>
              </select>
              <select
                value={setting}
                onChange={(e) => setSetting(e.target.value as 'Indoor' | 'Outdoor')}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Outdoor">Outdoor</option>
                <option value="Indoor">Indoor</option>
              </select>
              <input
                type="number"
                min="0"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(Number(e.target.value))}
                placeholder="Est. cost"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Short description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddingModal(false)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
              >
                Save Place
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign to Trip Modal */}
      {assignModal && selectedTargetTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAddToItinerary}
            className="w-full max-w-sm rounded-[20px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Add “{assignModal.title}” to itinerary
            </h3>

            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Select trip
              </span>
              <select
                value={targetTripId}
                onChange={(e) => {
                  setTargetTripId(e.target.value);
                  setTargetDay(1);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.destination}, {t.country}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Select day
              </span>
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {selectedTargetTrip.days.map((d) => (
                  <option key={d.dayNumber} value={d.dayNumber}>
                    Day {d.dayNumber} ({d.label})
                  </option>
                ))}
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
              >
                Add to Day {targetDay}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
