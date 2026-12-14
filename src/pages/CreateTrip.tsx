import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CloudRain,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { api, DestinationCandidate } from '../services/api';
import {
  ActivityLevel,
  CurrencyCode,
  GroupType,
  PreferredSetting,
  TravelPreferences,
  TravelStyle,
  Trip,
  WorkspaceSettings,
} from '../types';
import { addDays, daysBetween, formatMoney } from '../utils/formatters';
import { IMAGES } from '../assets/images';
import { SafeImage } from '../components/common/SafeImage';

interface CreateTripProps {
  settings: WorkspaceSettings;
  onTripCreated: (trip: Trip) => void;
}

const STEP_LABELS = ['Destination', 'Dates', 'Budget', 'Preferences', 'Generate'];

const INTEREST_OPTIONS = ['Nature', 'History', 'Food', 'Shopping', 'Art', 'Architecture'];

function previewImageFor(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('jaipur') || lower.includes('goa') || lower.includes('india')) return IMAGES.jaipur;
  if (lower.includes('kyoto') || lower.includes('tokyo') || lower.includes('japan')) return IMAGES.kyoto;
  if (lower.includes('reykjavik') || lower.includes('iceland') || lower.includes('zurich'))
    return IMAGES.reykjavik;
  return IMAGES.amalfi;
}

export const CreateTrip: React.FC<CreateTripProps> = ({ settings, onTripCreated }) => {
  const [step, setStep] = useState(1);

  // Step 1: Destination
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<DestinationCandidate[]>([]);
  const [searchingDest, setSearchingDest] = useState(false);
  const [selectedDest, setSelectedDest] = useState<DestinationCandidate>({
    name: 'Lisbon',
    country: 'Portugal',
    timezone: 'Europe/Lisbon',
    lat: 38.7223,
    lon: -9.1393,
  });

  // Step 2: Travel dates
  const defaultStart = addDays(new Date().toISOString().slice(0, 10), 4);
  const defaultEnd = addDays(defaultStart, 3);
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [forecastCheck, setForecastCheck] = useState<{
    loading: boolean;
    forecastAvailable: boolean;
    alertCount: number;
  }>({ loading: false, forecastAvailable: false, alertCount: 0 });

  // Step 3: Budget
  const [totalBudget, setTotalBudget] = useState<number>(45000);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultBudgetCurrency);

  // Step 4: Preferences
  const [preferences, setPreferences] = useState<TravelPreferences>(settings.defaultPreferences);

  // Step 5: Live SSE generation stages
  const [genStatus, setGenStatus] = useState<'idle' | 'running' | 'error'>('idle');
  const [genError, setGenError] = useState('');
  const [completedStages, setCompletedStages] = useState<string[]>([]);
  const [activeStageMsg, setActiveStageMsg] = useState('Initializing trip builder...');

  const rawDuration = Math.max(1, daysBetween(startDate, endDate));
  const duration = Math.min(10, rawDuration);
  const nights = Math.max(0, duration - 1);
  const dailyAvg = Math.round(totalBudget / duration);

  const suggestedCurrencyForCountry = (country: string): CurrencyCode | null => {
    const c = country.toLowerCase();
    if (c.includes('india')) return 'INR';
    if (c.includes('japan')) return 'JPY';
    if (c.includes('united kingdom') || c.includes('uk')) return 'GBP';
    if (c.includes('united states') || c.includes('usa')) return 'USD';
    if (
      c.includes('portugal') ||
      c.includes('italy') ||
      c.includes('france') ||
      c.includes('spain') ||
      c.includes('germany')
    ) {
      return 'EUR';
    }
    return null;
  };
  const localCurrencyHint = suggestedCurrencyForCountry(selectedDest.country);

  const applyDurationDays = (days: number) => {
    setEndDate(addDays(startDate, Math.max(0, days - 1)));
  };

  const budgetPresets = (() => {
    const perDayBase: Record<CurrencyCode, [number, number, number]> = {
      INR: [4000, 9000, 18000],
      USD: [80, 180, 350],
      EUR: [75, 165, 320],
      GBP: [65, 145, 280],
      JPY: [12000, 26000, 50000],
    };
    const [low, mid, high] = perDayBase[currency] || perDayBase.USD;
    return [
      { label: 'Budget', amount: low * duration },
      { label: 'Balanced', amount: mid * duration },
      { label: 'Comfort', amount: high * duration },
    ];
  })();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setSearchingDest(true);
      try {
        const res = await api.searchDestinations(searchQuery);
        if (active) setSuggestions(res);
      } catch {
        // ignore transient search errors
      } finally {
        if (active) setSearchingDest(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    if (step !== 2) return;
    let active = true;
    setForecastCheck((f) => ({ ...f, loading: true }));
    api
      .previewWeather({
        lat: selectedDest.lat,
        lon: selectedDest.lon,
        startDate,
        endDate,
      })
      .then((res) => {
        if (!active) return;
        const alertCount = res.days.filter((d) => d.status !== 'Good').length;
        setForecastCheck({
          loading: false,
          forecastAvailable: res.forecastAvailable,
          alertCount,
        });
      })
      .catch(() => {
        if (active) setForecastCheck({ loading: false, forecastAvailable: false, alertCount: 0 });
      });
    return () => {
      active = false;
    };
  }, [step, selectedDest, startDate, endDate]);

  const toggleInterest = (interest: string) => {
    setPreferences((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const handleGenerate = async () => {
    setStep(5);
    setGenStatus('running');
    setGenError('');
    setCompletedStages([]);
    setActiveStageMsg('Starting AI itinerary pipeline...');

    try {
      const trip = await api.generateTripStream(
        {
          destination: selectedDest.name,
          country: selectedDest.country,
          timezone: selectedDest.timezone,
          coordinates: { lat: selectedDest.lat, lon: selectedDest.lon },
          startDate,
          endDate,
          totalBudget,
          currency,
          preferences,
        },
        (stage, message) => {
          setCompletedStages((prev) => (prev.includes(stage) ? prev : [...prev, stage]));
          setActiveStageMsg(message);
        }
      );
      onTripCreated(trip);
    } catch (err) {
      setGenStatus('error');
      setGenError(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    }
  };

  const pipelineStages = [
    { key: 'weather', label: 'Checking available weather data' },
    { key: 'attractions', label: 'Discovering real attractions' },
    { key: 'organizing', label: 'Organizing activities' },
    { key: 'expenses', label: 'Calculating estimated expenses' },
    { key: 'finalizing', label: 'Preparing your itinerary' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AI Trip Planner
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Build a personalized, weather-aware itinerary and daily budget in five guided steps.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEP_LABELS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <button
              key={label}
              type="button"
              disabled={genStatus === 'running' || num === 5}
              onClick={() => num < 5 && setStep(num)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active
                  ? 'border-teal-500 bg-teal-500/12 text-teal-600 dark:text-teal-300'
                  : done
                    ? 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-white/[0.06] bg-white/50 dark:bg-[#0C1320] text-slate-400'
              }`}
            >
              <p className="font-mono text-[11px] tabular-nums">0{num}</p>
              <p className="text-xs font-semibold truncate">{label}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-[20px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-6 sm:p-8">
        {/* Step 1: Destination */}
        {step === 1 && (
          <div className="grid md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Where are you heading?
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Search any global city to pull coordinates, timezone, and forecast readiness.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city or country (e.g. Lisbon, Kyoto, Jaipur)..."
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear destination search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {searchingDest
                    ? 'Searching global destinations...'
                    : searchQuery.trim()
                      ? `Results for "${searchQuery.trim()}"`
                      : 'Suggested destinations'}
                </p>
                {suggestions.length === 0 && !searchingDest ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-dashed border-slate-200 dark:border-white/10 p-4">
                    No matching cities found. Try a broader city or country name.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {suggestions.map((item) => {
                      const isSelected =
                        item.name === selectedDest.name && item.country === selectedDest.country;
                      return (
                        <button
                          key={`${item.name}-${item.lat}`}
                          type="button"
                          onClick={() => setSelectedDest(item)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'border-teal-500 bg-teal-500/12 text-teal-600 dark:text-teal-300'
                              : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{item.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.country} · {item.timezone}
                            </p>
                          </div>
                          <MapPin className="w-4 h-4 shrink-0 opacity-60" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-slate-50 dark:bg-[#0C1320]">
              <div className="h-44">
                <SafeImage
                  src={previewImageFor(selectedDest.name)}
                  alt={`${selectedDest.name}, ${selectedDest.country}`}
                  fallbackLabel={`${selectedDest.name}, ${selectedDest.country}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-2">
                <p className="text-xs text-teal-500 font-medium">Selected destination</p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {selectedDest.name}, {selectedDest.country}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 font-mono tabular-nums">
                  <p>Timezone: {selectedDest.timezone}</p>
                  <p>
                    Coords: {selectedDest.lat.toFixed(2)}, {selectedDest.lon.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Travel Dates */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Select travel dates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Wanderly checks 16-day forecast telemetry automatically for dates within window.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Departure date
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (nextStart > endDate) setEndDate(addDays(nextStart, 2));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Return date
                </span>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Quick length:</span>
              {[3, 5, 7, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => applyDurationDays(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    duration === d
                      ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-teal-500/40'
                  }`}
                >
                  {d} days
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0C1320] p-4 flex items-center gap-3">
                <Calendar className="w-5 h-5 text-teal-500 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Trip duration</p>
                  <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                    {duration} {duration === 1 ? 'day' : 'days'} · {nights}{' '}
                    {nights === 1 ? 'night' : 'nights'}
                  </p>
                  {rawDuration > 10 && (
                    <p className="text-[11px] text-amber-400 mt-0.5">
                      Selected {rawDuration} days — AI itinerary is capped at 10 days.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0C1320] p-4 flex items-center gap-3">
                {forecastCheck.loading ? (
                  <Loader2 className="w-5 h-5 text-teal-500 animate-spin shrink-0" />
                ) : forecastCheck.alertCount > 0 ? (
                  <CloudRain className="w-5 h-5 text-[#F97066] shrink-0" />
                ) : (
                  <Sun className="w-5 h-5 text-teal-500 shrink-0" />
                )}
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Weather telemetry status
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {forecastCheck.loading
                      ? 'Checking forecast window...'
                      : forecastCheck.forecastAvailable
                        ? forecastCheck.alertCount > 0
                          ? `Live forecast active · ${forecastCheck.alertCount} weather alert day`
                          : 'Live 16-day forecast available'
                        : 'Seasonal climate model ready'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Budget */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Set your budget ceiling
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Wanderly AI calibrates attraction, dining, and transport choices to fit your target.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <label className="sm:col-span-2 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Total trip budget
                </span>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-4 py-2.5 text-lg font-mono font-semibold text-slate-900 dark:text-white tabular-nums"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Currency
                </span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-3 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="JPY">JPY (¥)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Smart presets:</span>
              {budgetPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTotalBudget(preset.amount)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    totalBudget === preset.amount
                      ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-teal-500/40'
                  }`}
                >
                  {preset.label} · {formatMoney(preset.amount, currency, true)}
                </button>
              ))}
              {localCurrencyHint && localCurrencyHint !== currency && (
                <button
                  type="button"
                  onClick={() => setCurrency(localCurrencyHint)}
                  className="ml-auto px-3 py-1.5 rounded-lg text-xs font-medium border border-teal-500/30 bg-teal-500/10 text-teal-500 dark:text-teal-300 hover:bg-teal-500/20 transition-colors"
                >
                  Switch to {localCurrencyHint} for {selectedDest.country}
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0C1320] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Daily average budget ({duration} days)
                </span>
                <span className="font-mono text-xl font-semibold text-teal-500 tabular-nums">
                  {formatMoney(dailyAvg, currency)} / day
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-white/[0.06]">
                {[
                  { label: 'Activities & Sightseeing', pct: 0.35 },
                  { label: 'Food & Dining', pct: 0.3 },
                  { label: 'Local Transport', pct: 0.2 },
                  { label: 'Shopping & Buffer', pct: 0.15 },
                ].map((b) => (
                  <div key={b.label}>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.label}</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {formatMoney(Math.round(totalBudget * b.pct), currency)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Preferences */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Tune your travel preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Passed directly to the itinerary planner to shape pace and venue selection.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Travel style
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Relaxed', 'Balanced', 'Adventure'] as TravelStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, travelStyle: style }))}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.travelStyle === style
                          ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Group type
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Solo', 'Couple', 'Friends', 'Family'] as GroupType[]).map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, groupType: grp }))}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.groupType === grp
                          ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Activity level
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Low', 'Moderate', 'High'] as ActivityLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, activityLevel: lvl }))}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.activityLevel === lvl
                          ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Preferred activities
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Indoor', 'Outdoor', 'Both'] as PreferredSetting[]).map((setting) => (
                    <button
                      key={setting}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, preferredActivities: setting }))}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.preferredActivities === setting
                          ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {setting}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Interests
              </p>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const selected = preferences.interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        selected
                          ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded-2xl border border-teal-500/25 bg-teal-500/5 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
                <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                <span>
                  <strong className="text-slate-900 dark:text-white">
                    {selectedDest.name}, {selectedDest.country}
                  </strong>{' '}
                  · {duration} days ({nights} nights) · {formatMoney(totalBudget, currency)} ·{' '}
                  {preferences.travelStyle} ({preferences.groupType})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Real Backend Progress */}
        {step === 5 && (
          <div className="py-4 space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Building your {selectedDest.name} command plan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{activeStageMsg}</p>
            </div>

            <div className="space-y-3">
              {pipelineStages.map((stage, index) => {
                const isDone = completedStages.includes(stage.key);
                const isCurrent =
                  !isDone &&
                  genStatus === 'running' &&
                  index === completedStages.length;

                return (
                  <div
                    key={stage.key}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 transition-colors ${
                      isDone
                        ? 'border-teal-500/30 bg-teal-500/8'
                        : isCurrent
                          ? 'border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#0C1320]'
                          : 'border-slate-200 dark:border-white/[0.06]'
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {stage.label}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 text-teal-400 animate-spin shrink-0" />
                    ) : (
                      <span className="text-xs font-mono text-slate-400">Pending</span>
                    )}
                  </div>
                );
              })}
            </div>

            {genStatus === 'error' && (
              <div className="rounded-2xl border border-[#F97066]/40 bg-[#F97066]/10 p-4 space-y-3">
                <p className="text-sm font-semibold text-[#F97066]">Generation paused</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{genError}</p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-4 py-2"
                  >
                    Retry Generation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGenStatus('idle');
                      setStep(4);
                    }}
                    className="rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold px-4 py-2"
                  >
                    Back to Preferences
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard Footer Controls */}
        {step < 5 && (
          <div className="flex items-center justify-between pt-6 mt-8 border-t border-slate-200 dark:border-white/[0.08]">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-5 py-2.5 transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs px-6 py-2.5 transition-colors"
              >
                <span>Generate Itinerary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
