import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Activity,
  AlternativeSuggestion,
  CurrencyCode,
  DayWeather,
  Expense,
  SavedPlace,
  TravelPreferences,
  Trip,
  TripDay,
  WorkspaceData,
  WorkspaceSettings,
} from '../types.js';

const DEFAULT_SETTINGS: WorkspaceSettings = {
  homeCurrency: 'INR',
  defaultBudgetCurrency: 'INR',
  temperatureUnit: 'C',
  theme: 'dark',
  defaultPreferences: {
    travelStyle: 'Balanced',
    interests: ['History', 'Food', 'Nature'],
    activityLevel: 'Moderate',
    groupType: 'Couple',
    preferredActivities: 'Both',
  },
  notifications: {
    weatherAlerts: true,
    budgetThreshold: true,
    itineraryReminders: true,
  },
};

function mapActivityRow(row: Record<string, unknown>): Activity {
  return {
    id: String(row.id),
    timeSlot: String(row.time_slot),
    title: String(row.title),
    description: String(row.description ?? ''),
    category: row.category as Activity['category'],
    setting: row.setting as Activity['setting'],
    durationHours: Number(row.duration_hours ?? 2),
    estimatedCost: Number(row.estimated_cost ?? 0),
    completed: Boolean(row.completed),
    notes: row.notes ? String(row.notes) : undefined,
    locationName: row.location_name ? String(row.location_name) : undefined,
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    replacedFromTitle: row.replaced_from_title ? String(row.replaced_from_title) : undefined,
  };
}

function mapSuggestionRow(row: Record<string, unknown>): AlternativeSuggestion {
  return {
    id: String(row.id),
    forActivityId: String(row.for_activity_id),
    forActivityTitle: String(row.for_activity_title),
    dayNumber: Number(row.day_number),
    title: String(row.title),
    description: String(row.description),
    reason: String(row.reason),
    category: row.category as AlternativeSuggestion['category'],
    setting: row.setting as AlternativeSuggestion['setting'],
    durationHours: Number(row.duration_hours ?? 2),
    estimatedCost: Number(row.estimated_cost ?? 0),
    costDifference: Number(row.cost_difference ?? 0),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    status: row.status as AlternativeSuggestion['status'],
  };
}

function mapExpenseRow(row: Record<string, unknown>): Expense {
  return {
    id: String(row.id),
    tripId: String(row.trip_id),
    description: String(row.description),
    originalAmount: Number(row.original_amount),
    originalCurrency: row.original_currency as CurrencyCode,
    convertedAmount: Number(row.converted_amount),
    baseCurrency: row.base_currency as CurrencyCode,
    exchangeRate: Number(row.exchange_rate),
    conversionDate: String(row.conversion_date),
    category: row.category as Expense['category'],
    date: String(row.date),
    notes: row.notes ? String(row.notes) : undefined,
  };
}

function mapSavedPlaceRow(row: Record<string, unknown>): SavedPlace {
  return {
    id: String(row.id),
    title: String(row.title),
    destination: String(row.destination),
    country: String(row.country),
    category: row.category as SavedPlace['category'],
    setting: row.setting as SavedPlace['setting'],
    estimatedCost: Number(row.estimated_cost ?? 0),
    currency: row.currency as CurrencyCode,
    durationHours: Number(row.duration_hours ?? 2),
    description: String(row.description ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    savedAt: String(row.saved_at),
  };
}

function mapSettingsRow(row: Record<string, unknown> | null): WorkspaceSettings {
  if (!row) return DEFAULT_SETTINGS;
  return {
    homeCurrency: (row.home_currency as CurrencyCode) || DEFAULT_SETTINGS.homeCurrency,
    defaultBudgetCurrency:
      (row.default_budget_currency as CurrencyCode) || DEFAULT_SETTINGS.defaultBudgetCurrency,
    temperatureUnit: (row.temperature_unit as 'C' | 'F') || DEFAULT_SETTINGS.temperatureUnit,
    theme: (row.theme as 'dark' | 'light' | 'system') || DEFAULT_SETTINGS.theme,
    defaultPreferences:
      (row.default_preferences as TravelPreferences) || DEFAULT_SETTINGS.defaultPreferences,
    notifications:
      (row.notifications as WorkspaceSettings['notifications']) || DEFAULT_SETTINGS.notifications,
  };
}

export async function readWorkspace(
  supabase: SupabaseClient,
  userId: string
): Promise<WorkspaceData> {
  const [settingsRes, tripsRes, daysRes, actsRes, sugsRes, expRes, savedRes] = await Promise.all([
    supabase.from('workspace_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('trips').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('trip_days').select('*').eq('user_id', userId).order('day_number', { ascending: true }),
    supabase.from('activities').select('*').eq('user_id', userId).order('position', { ascending: true }),
    supabase.from('alternative_suggestions').select('*').eq('user_id', userId),
    supabase.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false }),
    supabase.from('saved_places').select('*').eq('user_id', userId).order('saved_at', { ascending: false }),
  ]);

  for (const r of [settingsRes, tripsRes, daysRes, actsRes, sugsRes, expRes, savedRes]) {
    if (r.error) throw new Error(r.error.message);
  }

  let settingsRow = settingsRes.data;
  if (!settingsRow) {
    const { data: inserted, error: insertErr } = await supabase
      .from('workspace_settings')
      .upsert({ user_id: userId }, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (!insertErr) settingsRow = inserted;
  }

  const actsByTripDay = new Map<string, Activity[]>();
  for (const row of actsRes.data || []) {
    const key = `${row.trip_id}:${row.day_number}`;
    const list = actsByTripDay.get(key) || [];
    list.push(mapActivityRow(row));
    actsByTripDay.set(key, list);
  }

  const daysByTrip = new Map<string, TripDay[]>();
  for (const row of daysRes.data || []) {
    const list = daysByTrip.get(String(row.trip_id)) || [];
    list.push({
      dayNumber: Number(row.day_number),
      date: String(row.date),
      label: String(row.label),
      weather: row.weather as DayWeather,
      activities: actsByTripDay.get(`${row.trip_id}:${row.day_number}`) || [],
    });
    daysByTrip.set(String(row.trip_id), list);
  }

  const sugsByTrip = new Map<string, AlternativeSuggestion[]>();
  for (const row of sugsRes.data || []) {
    const list = sugsByTrip.get(String(row.trip_id)) || [];
    list.push(mapSuggestionRow(row));
    sugsByTrip.set(String(row.trip_id), list);
  }

  const trips: Trip[] = (tripsRes.data || []).map((row) => ({
    id: String(row.id),
    destination: String(row.destination),
    country: String(row.country),
    timezone: String(row.timezone),
    coordinates: { lat: Number(row.lat), lon: Number(row.lon) },
    coverImage: String(row.cover_image),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    totalBudget: Number(row.total_budget),
    currency: row.currency as CurrencyCode,
    preferences: row.preferences as TravelPreferences,
    days: daysByTrip.get(String(row.id)) || [],
    suggestions: sugsByTrip.get(String(row.id)) || [],
    createdAt: String(row.created_at),
  }));

  return {
    trips,
    expenses: (expRes.data || []).map(mapExpenseRow),
    savedPlaces: (savedRes.data || []).map(mapSavedPlaceRow),
    settings: mapSettingsRow(settingsRow),
  };
}

export async function getTripById(
  supabase: SupabaseClient,
  userId: string,
  tripId: string
): Promise<Trip | null> {
  const ws = await readWorkspace(supabase, userId);
  return ws.trips.find((t) => t.id === tripId) || null;
}

export async function createTrip(
  supabase: SupabaseClient,
  userId: string,
  trip: Trip
): Promise<Trip> {
  const { error: tripErr } = await supabase.from('trips').insert({
    id: trip.id,
    user_id: userId,
    destination: trip.destination,
    country: trip.country,
    timezone: trip.timezone,
    lat: trip.coordinates.lat,
    lon: trip.coordinates.lon,
    cover_image: trip.coverImage,
    start_date: trip.startDate,
    end_date: trip.endDate,
    total_budget: trip.totalBudget,
    currency: trip.currency,
    preferences: trip.preferences,
    created_at: trip.createdAt,
  });
  if (tripErr) throw new Error(tripErr.message);

  if (trip.days.length > 0) {
    const { error: daysErr } = await supabase.from('trip_days').insert(
      trip.days.map((d) => ({
        trip_id: trip.id,
        user_id: userId,
        day_number: d.dayNumber,
        date: d.date,
        label: d.label,
        weather: d.weather,
      }))
    );
    if (daysErr) throw new Error(daysErr.message);

    const activityRows = trip.days.flatMap((d) =>
      d.activities.map((a, idx) => ({
        id: a.id,
        trip_id: trip.id,
        day_number: d.dayNumber,
        user_id: userId,
        position: idx,
        time_slot: a.timeSlot,
        title: a.title,
        description: a.description,
        category: a.category,
        setting: a.setting,
        duration_hours: a.durationHours,
        estimated_cost: a.estimatedCost,
        completed: a.completed,
        notes: a.notes ?? null,
        location_name: a.locationName ?? null,
        image_url: a.imageUrl ?? null,
        replaced_from_title: a.replacedFromTitle ?? null,
      }))
    );
    if (activityRows.length > 0) {
      const { error: actErr } = await supabase.from('activities').insert(activityRows);
      if (actErr) throw new Error(actErr.message);
    }
  }

  if (trip.suggestions.length > 0) {
    const { error: sugErr } = await supabase.from('alternative_suggestions').insert(
      trip.suggestions.map((s) => ({
        id: s.id,
        trip_id: trip.id,
        user_id: userId,
        for_activity_id: s.forActivityId,
        for_activity_title: s.forActivityTitle,
        day_number: s.dayNumber,
        title: s.title,
        description: s.description,
        reason: s.reason,
        category: s.category,
        setting: s.setting,
        duration_hours: s.durationHours,
        estimated_cost: s.estimatedCost,
        cost_difference: s.costDifference,
        image_url: s.imageUrl ?? null,
        status: s.status,
      }))
    );
    if (sugErr) throw new Error(sugErr.message);
  }

  return trip;
}

export async function updateTripMeta(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  patch: Partial<Trip>
): Promise<Trip | null> {
  const updatePayload: Record<string, unknown> = {};
  if (patch.destination !== undefined) updatePayload.destination = patch.destination;
  if (patch.country !== undefined) updatePayload.country = patch.country;
  if (patch.totalBudget !== undefined) updatePayload.total_budget = patch.totalBudget;
  if (patch.currency !== undefined) updatePayload.currency = patch.currency;
  if (patch.preferences !== undefined) updatePayload.preferences = patch.preferences;

  if (Object.keys(updatePayload).length > 0) {
    const { error } = await supabase
      .from('trips')
      .update(updatePayload)
      .eq('id', tripId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  }

  return getTripById(supabase, userId, tripId);
}

export async function replaceTripActivities(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  days: TripDay[]
): Promise<Trip | null> {
  const { error: delErr } = await supabase
    .from('activities')
    .delete()
    .eq('trip_id', tripId)
    .eq('user_id', userId);
  if (delErr) throw new Error(delErr.message);

  const activityRows = days.flatMap((d) =>
    d.activities.map((a, idx) => ({
      id: a.id,
      trip_id: tripId,
      day_number: d.dayNumber,
      user_id: userId,
      position: idx,
      time_slot: a.timeSlot,
      title: a.title,
      description: a.description,
      category: a.category,
      setting: a.setting,
      duration_hours: a.durationHours,
      estimated_cost: a.estimatedCost,
      completed: a.completed,
      notes: a.notes ?? null,
      location_name: a.locationName ?? null,
      image_url: a.imageUrl ?? null,
      replaced_from_title: a.replacedFromTitle ?? null,
    }))
  );
  if (activityRows.length > 0) {
    const { error: insErr } = await supabase.from('activities').insert(activityRows);
    if (insErr) throw new Error(insErr.message);
  }

  return getTripById(supabase, userId, tripId);
}

export async function deleteTrip(
  supabase: SupabaseClient,
  userId: string,
  tripId: string
): Promise<void> {
  const { error } = await supabase.from('trips').delete().eq('id', tripId).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function addActivity(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  dayNumber: number,
  activity: Activity
): Promise<Trip | null> {
  const { count } = await supabase
    .from('activities')
    .select('id', { count: 'exact', head: true })
    .eq('trip_id', tripId)
    .eq('day_number', dayNumber)
    .eq('user_id', userId);

  const { error } = await supabase.from('activities').insert({
    id: activity.id,
    trip_id: tripId,
    day_number: dayNumber,
    user_id: userId,
    position: count ?? 0,
    time_slot: activity.timeSlot,
    title: activity.title,
    description: activity.description,
    category: activity.category,
    setting: activity.setting,
    duration_hours: activity.durationHours,
    estimated_cost: activity.estimatedCost,
    completed: activity.completed,
    notes: activity.notes ?? null,
    location_name: activity.locationName ?? null,
    image_url: activity.imageUrl ?? null,
    replaced_from_title: activity.replacedFromTitle ?? null,
  });
  if (error) throw new Error(error.message);

  return getTripById(supabase, userId, tripId);
}

export async function updateActivity(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  dayNumber: number,
  activityId: string,
  patch: Partial<Activity>
): Promise<Trip | null> {
  const updatePayload: Record<string, unknown> = {};
  if (patch.timeSlot !== undefined) updatePayload.time_slot = patch.timeSlot;
  if (patch.title !== undefined) updatePayload.title = patch.title;
  if (patch.description !== undefined) updatePayload.description = patch.description;
  if (patch.category !== undefined) updatePayload.category = patch.category;
  if (patch.setting !== undefined) updatePayload.setting = patch.setting;
  if (patch.durationHours !== undefined) updatePayload.duration_hours = patch.durationHours;
  if (patch.estimatedCost !== undefined) updatePayload.estimated_cost = patch.estimatedCost;
  if (patch.completed !== undefined) updatePayload.completed = patch.completed;
  if (patch.notes !== undefined) updatePayload.notes = patch.notes;
  if (patch.locationName !== undefined) updatePayload.location_name = patch.locationName;
  if (patch.imageUrl !== undefined) updatePayload.image_url = patch.imageUrl;
  if (patch.replacedFromTitle !== undefined) updatePayload.replaced_from_title = patch.replacedFromTitle;

  if (Object.keys(updatePayload).length > 0) {
    const { error } = await supabase
      .from('activities')
      .update(updatePayload)
      .eq('id', activityId)
      .eq('trip_id', tripId)
      .eq('day_number', dayNumber)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  }

  return getTripById(supabase, userId, tripId);
}

export async function deleteActivity(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  dayNumber: number,
  activityId: string
): Promise<Trip | null> {
  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('trip_id', tripId)
    .eq('day_number', dayNumber)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);

  return getTripById(supabase, userId, tripId);
}

export async function reorderActivities(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  dayNumber: number,
  orderedIds: string[]
): Promise<Trip | null> {
  await Promise.all(
    orderedIds.map((id, idx) =>
      supabase
        .from('activities')
        .update({ position: idx })
        .eq('id', id)
        .eq('trip_id', tripId)
        .eq('day_number', dayNumber)
        .eq('user_id', userId)
    )
  );
  return getTripById(supabase, userId, tripId);
}

export async function replacePendingSuggestions(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  activityId: string,
  suggestions: AlternativeSuggestion[]
): Promise<Trip | null> {
  const { error: delErr } = await supabase
    .from('alternative_suggestions')
    .delete()
    .eq('trip_id', tripId)
    .eq('user_id', userId)
    .eq('for_activity_id', activityId)
    .eq('status', 'pending');
  if (delErr) throw new Error(delErr.message);

  if (suggestions.length > 0) {
    const { error: insErr } = await supabase.from('alternative_suggestions').insert(
      suggestions.map((s) => ({
        id: s.id,
        trip_id: tripId,
        user_id: userId,
        for_activity_id: s.forActivityId,
        for_activity_title: s.forActivityTitle,
        day_number: s.dayNumber,
        title: s.title,
        description: s.description,
        reason: s.reason,
        category: s.category,
        setting: s.setting,
        duration_hours: s.durationHours,
        estimated_cost: s.estimatedCost,
        cost_difference: s.costDifference,
        image_url: s.imageUrl ?? null,
        status: s.status,
      }))
    );
    if (insErr) throw new Error(insErr.message);
  }

  return getTripById(supabase, userId, tripId);
}

export async function replanTripSuggestions(
  supabase: SupabaseClient,
  userId: string,
  tripId: string,
  params: { action: 'accept' | 'reject' | 'accept-all'; suggestionId?: string; dayNumber?: number }
): Promise<{ trip: Trip; updatedDays: number[] } | null> {
  const trip = await getTripById(supabase, userId, tripId);
  if (!trip) return null;

  const { action, suggestionId, dayNumber } = params;

  if (action === 'reject' && suggestionId) {
    const { error } = await supabase
      .from('alternative_suggestions')
      .update({ status: 'rejected' })
      .eq('id', suggestionId)
      .eq('trip_id', tripId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);

    const updated = await getTripById(supabase, userId, tripId);
    return updated ? { trip: updated, updatedDays: [] } : null;
  }

  const targets =
    action === 'accept-all'
      ? trip.suggestions.filter(
          (s) => s.status === 'pending' && (dayNumber === undefined || s.dayNumber === dayNumber)
        )
      : trip.suggestions.filter((s) => s.id === suggestionId && s.status === 'pending');

  const updatedDayNumbers = new Set<number>();
  const handledActivities = new Set<string>();

  for (const sug of targets) {
    if (handledActivities.has(sug.forActivityId)) continue;
    const day = trip.days.find((d) => d.dayNumber === sug.dayNumber);
    const orig = day?.activities.find((a) => a.id === sug.forActivityId);
    if (!day || !orig) continue;

    const { error: actErr } = await supabase
      .from('activities')
      .update({
        title: sug.title,
        description: sug.description,
        category: sug.category,
        setting: 'Indoor',
        duration_hours: sug.durationHours,
        estimated_cost: sug.estimatedCost,
        image_url: sug.imageUrl || orig.imageUrl || null,
        replaced_from_title: orig.title,
        notes: `Weather-adapted replacement for ${orig.title}. ${sug.reason}`,
      })
      .eq('id', orig.id)
      .eq('trip_id', tripId)
      .eq('user_id', userId);
    if (actErr) throw new Error(actErr.message);

    const { error: acceptErr } = await supabase
      .from('alternative_suggestions')
      .update({ status: 'accepted' })
      .eq('id', sug.id)
      .eq('trip_id', tripId)
      .eq('user_id', userId);
    if (acceptErr) throw new Error(acceptErr.message);

    await supabase
      .from('alternative_suggestions')
      .update({ status: 'rejected' })
      .eq('trip_id', tripId)
      .eq('user_id', userId)
      .eq('for_activity_id', sug.forActivityId)
      .eq('status', 'pending')
      .neq('id', sug.id);

    handledActivities.add(sug.forActivityId);
    updatedDayNumbers.add(sug.dayNumber);
  }

  const updated = await getTripById(supabase, userId, tripId);
  return updated ? { trip: updated, updatedDays: Array.from(updatedDayNumbers) } : null;
}

export async function createExpense(
  supabase: SupabaseClient,
  userId: string,
  expense: Expense
): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      id: expense.id,
      trip_id: expense.tripId,
      user_id: userId,
      description: expense.description,
      original_amount: expense.originalAmount,
      original_currency: expense.originalCurrency,
      converted_amount: expense.convertedAmount,
      base_currency: expense.baseCurrency,
      exchange_rate: expense.exchangeRate,
      conversion_date: expense.conversionDate,
      category: expense.category,
      date: expense.date,
      notes: expense.notes ?? null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapExpenseRow(data);
}

export async function updateExpense(
  supabase: SupabaseClient,
  userId: string,
  id: string,
  patch: Partial<Expense>
): Promise<Expense | null> {
  const updatePayload: Record<string, unknown> = {};
  if (patch.description !== undefined) updatePayload.description = patch.description;
  if (patch.originalAmount !== undefined) updatePayload.original_amount = patch.originalAmount;
  if (patch.originalCurrency !== undefined) updatePayload.original_currency = patch.originalCurrency;
  if (patch.convertedAmount !== undefined) updatePayload.converted_amount = patch.convertedAmount;
  if (patch.baseCurrency !== undefined) updatePayload.base_currency = patch.baseCurrency;
  if (patch.exchangeRate !== undefined) updatePayload.exchange_rate = patch.exchangeRate;
  if (patch.conversionDate !== undefined) updatePayload.conversion_date = patch.conversionDate;
  if (patch.category !== undefined) updatePayload.category = patch.category;
  if (patch.date !== undefined) updatePayload.date = patch.date;
  if (patch.notes !== undefined) updatePayload.notes = patch.notes;

  const { data, error } = await supabase
    .from('expenses')
    .update(updatePayload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapExpenseRow(data) : null;
}

export async function deleteExpense(
  supabase: SupabaseClient,
  userId: string,
  id: string
): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id).eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function createSavedPlace(
  supabase: SupabaseClient,
  userId: string,
  place: SavedPlace
): Promise<SavedPlace> {
  const { data, error } = await supabase
    .from('saved_places')
    .insert({
      id: place.id,
      user_id: userId,
      title: place.title,
      destination: place.destination,
      country: place.country,
      category: place.category,
      setting: place.setting,
      estimated_cost: place.estimatedCost,
      currency: place.currency,
      duration_hours: place.durationHours,
      description: place.description,
      image_url: place.imageUrl ?? null,
      saved_at: place.savedAt,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapSavedPlaceRow(data);
}

export async function deleteSavedPlace(
  supabase: SupabaseClient,
  userId: string,
  id: string
): Promise<void> {
  const { error } = await supabase
    .from('saved_places')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function updateSettings(
  supabase: SupabaseClient,
  userId: string,
  patch: Partial<WorkspaceSettings>
): Promise<WorkspaceSettings> {
  const updatePayload: Record<string, unknown> = {
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
  if (patch.homeCurrency !== undefined) updatePayload.home_currency = patch.homeCurrency;
  if (patch.defaultBudgetCurrency !== undefined)
    updatePayload.default_budget_currency = patch.defaultBudgetCurrency;
  if (patch.temperatureUnit !== undefined) updatePayload.temperature_unit = patch.temperatureUnit;
  if (patch.theme !== undefined) updatePayload.theme = patch.theme;
  if (patch.defaultPreferences !== undefined)
    updatePayload.default_preferences = patch.defaultPreferences;
  if (patch.notifications !== undefined) updatePayload.notifications = patch.notifications;

  const { data, error } = await supabase
    .from('workspace_settings')
    .upsert(updatePayload, { onConflict: 'user_id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapSettingsRow(data);
}

export async function resetWorkspace(
  supabase: SupabaseClient,
  userId: string
): Promise<WorkspaceData> {
  await Promise.all([
    supabase.from('trips').delete().eq('user_id', userId),
    supabase.from('saved_places').delete().eq('user_id', userId),
    supabase
      .from('workspace_settings')
      .upsert(
        {
          user_id: userId,
          home_currency: DEFAULT_SETTINGS.homeCurrency,
          default_budget_currency: DEFAULT_SETTINGS.defaultBudgetCurrency,
          temperature_unit: DEFAULT_SETTINGS.temperatureUnit,
          theme: DEFAULT_SETTINGS.theme,
          default_preferences: DEFAULT_SETTINGS.defaultPreferences,
          notifications: DEFAULT_SETTINGS.notifications,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      ),
  ]);
  return readWorkspace(supabase, userId);
}
