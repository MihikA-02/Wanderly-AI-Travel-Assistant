import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { readWorkspace, resetWorkspace, writeWorkspace } from './src/server/store';
import {
  chatWithTravelAssistant,
  generateStructuredItinerary,
  generateWeatherAlternatives,
  searchDestinationAttractions,
} from './src/server/groqService';
import { searchOpenTripMapAttractions } from './src/server/openTripMapService';
import { IMAGES } from './src/server/seedData';
import {
  Activity,
  AlternativeSuggestion,
  CurrencyCode,
  DayWeather,
  Expense,
  SavedPlace,
  TravelPreferences,
  Trip,
  TripDay,
} from './src/types';
import { addDays, daysBetween, formatShortDate } from './src/utils/formatters';

const CURATED_DESTINATIONS = [
  { name: 'Jaipur', country: 'India', timezone: 'Asia/Kolkata', lat: 26.9124, lon: 75.7873 },
  { name: 'Kyoto', country: 'Japan', timezone: 'Asia/Tokyo', lat: 35.0116, lon: 135.7681 },
  { name: 'Reykjavik', country: 'Iceland', timezone: 'Atlantic/Reykjavik', lat: 64.1466, lon: -21.9426 },
  { name: 'Amalfi', country: 'Italy', timezone: 'Europe/Rome', lat: 40.6333, lon: 14.6029 },
  { name: 'Lisbon', country: 'Portugal', timezone: 'Europe/Lisbon', lat: 38.7223, lon: -9.1393 },
  { name: 'Goa', country: 'India', timezone: 'Asia/Kolkata', lat: 15.2993, lon: 74.124 },
  { name: 'Zurich', country: 'Switzerland', timezone: 'Europe/Zurich', lat: 47.3769, lon: 8.5417 },
  { name: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo', lat: 35.6762, lon: 139.6503 },
  { name: 'Paris', country: 'France', timezone: 'Europe/Paris', lat: 48.8566, lon: 2.3522 },
  { name: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore', lat: 1.3521, lon: 103.8198 },
];

const INDOOR_KINDS =
  'museums,art_galleries,theatres_and_entertainments,cinemas,aquariums,shopping_malls,restaurants,cafes';

async function resolveDestinationCoordinates(
  destination: string,
  country?: string
): Promise<{ lat: number; lon: number }> {
  const query = country ? `${destination} ${country}` : destination;
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (response.ok) {
      const data = (await response.json()) as {
        results?: Array<{ latitude: number; longitude: number }>;
      };
      if (data.results?.length) {
        return { lat: data.results[0].latitude, lon: data.results[0].longitude };
      }
    }
  } catch {
    // Fallback to curated list
  }

  const curated = CURATED_DESTINATIONS.find(
    (d) => d.name.toLowerCase() === destination.trim().toLowerCase()
  );
  if (curated) {
    return { lat: curated.lat, lon: curated.lon };
  }
  throw new Error(`Could not resolve coordinates for "${destination}".`);
}

function pickCoverImage(destination: string): string {
  const lower = destination.toLowerCase();
  if (lower.includes('jaipur') || lower.includes('udaipur') || lower.includes('india') || lower.includes('goa')) {
    return IMAGES.jaipur;
  }
  if (lower.includes('kyoto') || lower.includes('tokyo') || lower.includes('japan')) {
    return IMAGES.kyoto;
  }
  if (lower.includes('iceland') || lower.includes('reykjavik') || lower.includes('norway') || lower.includes('zurich')) {
    return IMAGES.reykjavik;
  }
  return IMAGES.amalfi;
}

function wmoToCondition(code: number): string {
  if (code === 0) return 'Sunny';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3 || code === 45 || code === 48) return 'Cloudy';
  if ((code >= 51 && code <= 63) || (code >= 80 && code <= 81)) return 'Rain';
  if (code >= 65 || code === 82 || code >= 95) return 'Heavy rain';
  if (code >= 71 && code <= 77) return 'Snow';
  return 'Partly cloudy';
}

async function fetchDestinationForecast(
  lat: number,
  lon: number,
  startDate: string,
  numDays: number
): Promise<{ forecastAvailable: boolean; days: DayWeather[] }> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,precipitation_probability_max,windspeed_10m_max&timezone=auto&forecast_days=16`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const json = (await res.json()) as {
        daily?: {
          time: string[];
          weathercode: number[];
          temperature_2m_max: number[];
          precipitation_probability_max: number[];
          windspeed_10m_max: number[];
        };
      };
      if (json.daily?.time?.length) {
        const mapped: DayWeather[] = [];
        let exactMatches = 0;
        for (let i = 0; i < numDays; i++) {
          const targetDate = addDays(startDate, i);
          const idx = json.daily.time.indexOf(targetDate);
          const useIdx = idx >= 0 ? idx : i % json.daily.time.length;
          if (idx >= 0) exactMatches++;

          const code = json.daily.weathercode[useIdx] ?? 1;
          const tempC = Math.round(json.daily.temperature_2m_max[useIdx] ?? 22);
          const rainProbability = Math.round(json.daily.precipitation_probability_max[useIdx] ?? 15);
          const windSpeedKmh = Math.round(json.daily.windspeed_10m_max[useIdx] ?? 12);
          const condition = wmoToCondition(code);
          const isHeavy = rainProbability >= 65 || condition === 'Heavy rain' || windSpeedKmh >= 35;
          const isAdvisory = !isHeavy && (rainProbability >= 40 || condition === 'Rain');

          mapped.push({
            condition,
            tempC,
            rainProbability,
            windSpeedKmh,
            status: isHeavy ? 'Alert' : isAdvisory ? 'Advisory' : 'Good',
            warningMessage: isHeavy
              ? `High precipitation risk (${rainProbability}%) or strong winds (${windSpeedKmh} km/h). Consider indoor alternatives.`
              : isAdvisory
                ? `Moderate rain chance (${rainProbability}%). Keep flexible indoor options ready.`
                : undefined,
          });
        }
        return { forecastAvailable: exactMatches > 0, days: mapped };
      }
    }
  } catch {
    // Fallback to seasonal estimate below
  }

  // Seasonal estimate fallback when Open-Meteo unreachable or out of window
  const fallbackDays: DayWeather[] = [];
  for (let i = 0; i < numDays; i++) {
    const isRainDay = i === 2 && numDays >= 3;
    fallbackDays.push({
      condition: isRainDay ? 'Heavy rain' : i % 2 === 0 ? 'Sunny' : 'Partly cloudy',
      tempC: Math.round(lat > 50 ? 6 : Math.abs(lat) < 25 ? 27 : 21),
      rainProbability: isRainDay ? 80 : 15,
      windSpeedKmh: isRainDay ? 26 : 12,
      status: isRainDay ? 'Alert' : 'Good',
      warningMessage: isRainDay
        ? 'Seasonal rainfall spike projected for this date. Outdoor stops may require sheltered alternatives.'
        : undefined,
    });
  }
  return { forecastAvailable: false, days: fallbackDays };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Workspace snapshot
  app.get('/api/workspace', (_req, res) => {
    res.json(readWorkspace());
  });

  app.post('/api/workspace/reset', (_req, res) => {
    res.json(resetWorkspace());
  });

  // Destination search (Open-Meteo Geocoding + curated fallback)
  app.get('/api/destinations/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ results: CURATED_DESTINATIONS.slice(0, 6) });
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
      const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (response.ok) {
        const data = (await response.json()) as {
          results?: Array<{
            name: string;
            country?: string;
            timezone?: string;
            latitude: number;
            longitude: number;
          }>;
        };
        if (data.results?.length) {
          return res.json({
            results: data.results.map((r) => ({
              name: r.name,
              country: r.country || 'International',
              timezone: r.timezone || 'UTC',
              lat: r.latitude,
              lon: r.longitude,
            })),
          });
        }
      }
    } catch {
      // Fallback to curated list filter
    }

    const filtered = CURATED_DESTINATIONS.filter(
      (d) => d.name.toLowerCase().includes(q.toLowerCase()) || d.country.toLowerCase().includes(q.toLowerCase())
    );
    res.json({ results: filtered.length ? filtered : CURATED_DESTINATIONS.slice(0, 4) });
  });

  // Forecast preview check for Step 2
  app.get('/api/weather/preview', async (req, res) => {
    const lat = Number(req.query.lat) || 26.9124;
    const lon = Number(req.query.lon) || 75.7873;
    const startDate = String(req.query.startDate || new Date().toISOString().slice(0, 10));
    const endDate = String(req.query.endDate || startDate);
    const numDays = Math.min(10, daysBetween(startDate, endDate));
    const forecast = await fetchDestinationForecast(lat, lon, startDate, numDays);
    res.json(forecast);
  });

  // SSE Streaming Trip Generation (real staged progress!)
  app.post('/api/trips/generate', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const {
        destination,
        country,
        timezone,
        coordinates,
        startDate,
        endDate,
        totalBudget,
        currency,
        preferences,
      } = req.body as {
        destination: string;
        country: string;
        timezone: string;
        coordinates: { lat: number; lon: number };
        startDate: string;
        endDate: string;
        totalBudget: number;
        currency: CurrencyCode;
        preferences: TravelPreferences;
      };

      const numDays = Math.min(10, Math.max(1, daysBetween(startDate, endDate)));

      sendEvent({ stage: 'weather', message: `Checking available weather data for ${destination}...` });
      const forecast = await fetchDestinationForecast(
        coordinates?.lat ?? 26.9124,
        coordinates?.lon ?? 75.7873,
        startDate,
        numDays
      );

      const dayShells: Array<{ dayNumber: number; date: string; label: string; weather: DayWeather }> = [];
      for (let i = 0; i < numDays; i++) {
        const date = addDays(startDate, i);
        dayShells.push({
          dayNumber: i + 1,
          date,
          label: formatShortDate(date),
          weather: forecast.days[i] || {
            condition: 'Partly cloudy',
            tempC: 22,
            rainProbability: 15,
            windSpeedKmh: 12,
            status: 'Good',
          },
        });
      }

      sendEvent({ stage: 'attractions', message: `Discovering real attractions in ${destination}...` });
      const lat = coordinates?.lat ?? 26.9124;
      const lon = coordinates?.lon ?? 75.7873;
      const candidates = await searchOpenTripMapAttractions({
        destination,
        country,
        lat,
        lon,
        limit: Math.min(30, Math.max(12, numDays * 5)),
      });

      sendEvent({ stage: 'organizing', message: 'Organizing activities around daily conditions and preferences...' });

      const aiDays = await generateStructuredItinerary({
        destination,
        country,
        days: dayShells,
        totalBudget,
        currency,
        preferences,
        candidates,
      });

      sendEvent({ stage: 'expenses', message: 'Calculating estimated expenses and checking weather disruptions...' });

      const tripDays: TripDay[] = dayShells.map((shell) => {
        const matched = aiDays.find((d) => d.dayNumber === shell.dayNumber);
        const activities: Activity[] = (matched?.activities || []).map((a, idx) => ({
          id: `act-${Date.now()}-${shell.dayNumber}-${idx}`,
          timeSlot: a.timeSlot,
          title: a.title,
          description: a.description,
          category: a.category,
          setting: a.setting,
          durationHours: a.durationHours,
          estimatedCost: a.estimatedCost,
          completed: false,
          locationName: a.locationName,
        }));
        return {
          ...shell,
          activities,
        };
      });

      // Check for weather disruption days & generate indoor alternatives
      const suggestions: AlternativeSuggestion[] = [];
      const disruptedDays = tripDays.filter((d) => d.weather.status !== 'Good');
      if (disruptedDays.length > 0) {
        let indoorCandidates = candidates.filter((c) => c.inferredSetting === 'Indoor');
        if (indoorCandidates.length < 4) {
          try {
            const fetchedIndoor = await searchOpenTripMapAttractions({
              destination,
              country,
              lat,
              lon,
              kinds: INDOOR_KINDS,
              limit: 12,
            });
            const seen = new Set(indoorCandidates.map((c) => c.xid));
            for (const item of fetchedIndoor) {
              if (!seen.has(item.xid)) {
                indoorCandidates.push(item);
                seen.add(item.xid);
              }
            }
          } catch {
            // Proceed with any available indoor candidates
          }
        }

        if (indoorCandidates.length > 0) {
          for (const day of disruptedDays) {
            const outdoorActs = day.activities.filter((a) => a.setting === 'Outdoor').slice(0, 2);
            for (const outdoor of outdoorActs) {
              try {
                const alts = await generateWeatherAlternatives({
                  destination,
                  country,
                  currency,
                  dayNumber: day.dayNumber,
                  weather: day.weather,
                  affectedActivity: outdoor,
                  interests: preferences.interests,
                  indoorCandidates,
                });
                if (alts.length > 0) {
                  suggestions.push(alts[0]);
                }
              } catch {
                // Skip if no suitable indoor alternative could be matched
              }
            }
          }
        }
      }

      sendEvent({ stage: 'finalizing', message: 'Preparing your adaptive itinerary...' });

      const newTrip: Trip = {
        id: `trip-${Date.now()}`,
        destination,
        country,
        timezone: timezone || 'UTC',
        coordinates: coordinates || { lat: 0, lon: 0 },
        coverImage: pickCoverImage(destination),
        startDate,
        endDate,
        totalBudget: Number(totalBudget) || 40000,
        currency,
        preferences,
        days: tripDays,
        suggestions,
        createdAt: new Date().toISOString(),
      };

      const db = readWorkspace();
      db.trips.unshift(newTrip);
      writeWorkspace(db);

      sendEvent({ stage: 'complete', trip: newTrip });
      res.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate itinerary.';
      sendEvent({ stage: 'error', error: message });
      res.end();
    }
  });

  // Regenerate itinerary for an existing trip
  app.post('/api/trips/:id/regenerate', async (req, res) => {
    try {
      const db = readWorkspace();
      const tripIdx = db.trips.findIndex((t) => t.id === req.params.id);
      if (tripIdx === -1) return res.status(404).json({ error: 'Trip not found' });

      const trip = db.trips[tripIdx];
      const dayShells = trip.days.map((d) => ({
        dayNumber: d.dayNumber,
        date: d.date,
        label: d.label,
        weather: d.weather,
      }));

      const coords =
        trip.coordinates && (trip.coordinates.lat !== 0 || trip.coordinates.lon !== 0)
          ? trip.coordinates
          : await resolveDestinationCoordinates(trip.destination, trip.country);

      const candidates = await searchOpenTripMapAttractions({
        destination: trip.destination,
        country: trip.country,
        lat: coords.lat,
        lon: coords.lon,
        limit: Math.min(30, Math.max(12, dayShells.length * 5)),
      });

      const aiDays = await generateStructuredItinerary({
        destination: trip.destination,
        country: trip.country,
        days: dayShells,
        totalBudget: trip.totalBudget,
        currency: trip.currency,
        preferences: trip.preferences,
        candidates,
      });

      const updatedDays: TripDay[] = trip.days.map((day) => {
        const matched = aiDays.find((d) => d.dayNumber === day.dayNumber);
        const activities: Activity[] = (matched?.activities || []).map((a, idx) => ({
          id: `act-${Date.now()}-${day.dayNumber}-${idx}`,
          timeSlot: a.timeSlot,
          title: a.title,
          description: a.description,
          category: a.category,
          setting: a.setting,
          durationHours: a.durationHours,
          estimatedCost: a.estimatedCost,
          completed: false,
          locationName: a.locationName,
        }));
        return { ...day, activities };
      });

      const updatedTrip: Trip = { ...trip, days: updatedDays };
      db.trips[tripIdx] = updatedTrip;
      writeWorkspace(db);
      res.json(updatedTrip);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to regenerate itinerary.';
      res.status(500).json({ error: message });
    }
  });

  // Update trip metadata
  app.patch('/api/trips/:id', (req, res) => {
    const db = readWorkspace();
    const idx = db.trips.findIndex((t) => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Trip not found' });

    db.trips[idx] = { ...db.trips[idx], ...req.body };
    writeWorkspace(db);
    res.json(db.trips[idx]);
  });

  app.delete('/api/trips/:id', (req, res) => {
    const db = readWorkspace();
    db.trips = db.trips.filter((t) => t.id !== req.params.id);
    db.expenses = db.expenses.filter((e) => e.tripId !== req.params.id);
    writeWorkspace(db);
    res.json({ ok: true });
  });

  // Activity CRUD & Reorder
  app.post('/api/trips/:id/days/:dayNumber/activities', (req, res) => {
    const db = readWorkspace();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    const day = trip.days.find((d) => d.dayNumber === Number(req.params.dayNumber));
    if (!day) return res.status(404).json({ error: 'Day not found' });

    const newAct: Activity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completed: false,
      ...req.body,
    };
    day.activities.push(newAct);
    writeWorkspace(db);
    res.json(trip);
  });

  app.patch('/api/trips/:id/days/:dayNumber/activities/:activityId', (req, res) => {
    const db = readWorkspace();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    const day = trip.days.find((d) => d.dayNumber === Number(req.params.dayNumber));
    if (!day) return res.status(404).json({ error: 'Day not found' });

    const actIdx = day.activities.findIndex((a) => a.id === req.params.activityId);
    if (actIdx === -1) return res.status(404).json({ error: 'Activity not found' });

    day.activities[actIdx] = { ...day.activities[actIdx], ...req.body };
    writeWorkspace(db);
    res.json(trip);
  });

  app.delete('/api/trips/:id/days/:dayNumber/activities/:activityId', (req, res) => {
    const db = readWorkspace();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    const day = trip.days.find((d) => d.dayNumber === Number(req.params.dayNumber));
    if (!day) return res.status(404).json({ error: 'Day not found' });

    day.activities = day.activities.filter((a) => a.id !== req.params.activityId);
    writeWorkspace(db);
    res.json(trip);
  });

  app.put('/api/trips/:id/days/:dayNumber/reorder', (req, res) => {
    const db = readWorkspace();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    const day = trip.days.find((d) => d.dayNumber === Number(req.params.dayNumber));
    if (!day) return res.status(404).json({ error: 'Day not found' });

    const { orderedIds } = req.body as { orderedIds: string[] };
    const map = new Map(day.activities.map((a) => [a.id, a]));
    const reordered = orderedIds.map((id) => map.get(id)).filter((a): a is Activity => Boolean(a));
    if (reordered.length === day.activities.length) {
      day.activities = reordered;
      writeWorkspace(db);
    }
    res.json(trip);
  });

  // Weather Intelligence: AI Alternative Generation + Transactional Replanning
  app.post('/api/weather/alternatives', async (req, res) => {
    try {
      const { tripId, dayNumber, activityId } = req.body as {
        tripId: string;
        dayNumber: number;
        activityId: string;
      };
      const db = readWorkspace();
      const trip = db.trips.find((t) => t.id === tripId);
      if (!trip) return res.status(404).json({ error: 'Trip not found' });
      const day = trip.days.find((d) => d.dayNumber === dayNumber);
      if (!day) return res.status(404).json({ error: 'Day not found' });
      const act = day.activities.find((a) => a.id === activityId);
      if (!act) return res.status(404).json({ error: 'Activity not found' });

      const excludeTitles = trip.suggestions
        .filter((s) => s.forActivityId === activityId)
        .map((s) => s.title);

      const coords =
        trip.coordinates && (trip.coordinates.lat !== 0 || trip.coordinates.lon !== 0)
          ? trip.coordinates
          : await resolveDestinationCoordinates(trip.destination, trip.country);

      const indoorCandidates = await searchOpenTripMapAttractions({
        destination: trip.destination,
        country: trip.country,
        lat: coords.lat,
        lon: coords.lon,
        kinds: INDOOR_KINDS,
        limit: 12,
      });

      const newSuggestions = await generateWeatherAlternatives({
        destination: trip.destination,
        country: trip.country,
        currency: trip.currency,
        dayNumber,
        weather: day.weather,
        affectedActivity: act,
        interests: trip.preferences.interests,
        indoorCandidates,
        excludeTitles,
      });

      // Remove old pending suggestions for this activity and insert fresh one(s)
      trip.suggestions = trip.suggestions.filter(
        (s) => !(s.forActivityId === activityId && s.status === 'pending')
      );
      trip.suggestions.push(...newSuggestions);
      writeWorkspace(db);
      res.json(trip);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate alternative suggestions.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/trips/:id/replan', (req, res) => {
    const db = readWorkspace();
    const trip = db.trips.find((t) => t.id === req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const { action, suggestionId, dayNumber } = req.body as {
      action: 'accept' | 'reject' | 'accept-all';
      suggestionId?: string;
      dayNumber?: number;
    };

    if (action === 'reject' && suggestionId) {
      const sug = trip.suggestions.find((s) => s.id === suggestionId);
      if (sug) sug.status = 'rejected';
      writeWorkspace(db);
      return res.json({ trip, updatedDays: [] });
    }

    const targets =
      action === 'accept-all'
        ? trip.suggestions.filter(
            (s) => s.status === 'pending' && (dayNumber === undefined || s.dayNumber === dayNumber)
          )
        : trip.suggestions.filter((s) => s.id === suggestionId && s.status === 'pending');

    const updatedDayNumbers = new Set<number>();

    // Deduplicate by forActivityId so only 1 replacement applies per original activity
    const handledActivities = new Set<string>();
    for (const sug of targets) {
      if (handledActivities.has(sug.forActivityId)) continue;
      const day = trip.days.find((d) => d.dayNumber === sug.dayNumber);
      if (!day) continue;
      const actIdx = day.activities.findIndex((a) => a.id === sug.forActivityId);
      if (actIdx === -1) continue;

      const orig = day.activities[actIdx];
      day.activities[actIdx] = {
        ...orig,
        title: sug.title,
        description: sug.description,
        category: sug.category,
        setting: 'Indoor',
        durationHours: sug.durationHours,
        estimatedCost: sug.estimatedCost,
        imageUrl: sug.imageUrl || orig.imageUrl,
        replacedFromTitle: orig.title,
        notes: `Weather-adapted replacement for ${orig.title}. ${sug.reason}`,
      };
      sug.status = 'accepted';
      handledActivities.add(sug.forActivityId);
      updatedDayNumbers.add(sug.dayNumber);

      // Mark sibling pending suggestions for the same activity as rejected
      for (const other of trip.suggestions) {
        if (other.id !== sug.id && other.forActivityId === sug.forActivityId && other.status === 'pending') {
          other.status = 'rejected';
        }
      }
    }

    writeWorkspace(db);
    res.json({ trip, updatedDays: Array.from(updatedDayNumbers) });
  });

  // Search real destination attractions (OpenTripMap + Groq)
  app.post('/api/attractions/search', async (req, res) => {
    try {
      const { destination, country, query, currency, coordinates } = req.body as {
        destination: string;
        country?: string;
        query?: string;
        currency: CurrencyCode;
        coordinates?: { lat: number; lon: number };
      };
      const coords =
        coordinates && (coordinates.lat !== 0 || coordinates.lon !== 0)
          ? coordinates
          : await resolveDestinationCoordinates(destination, country);

      const candidates = await searchOpenTripMapAttractions({
        destination,
        country,
        lat: coords.lat,
        lon: coords.lon,
        query,
        limit: 8,
      });

      const results = await searchDestinationAttractions({
        destination,
        country,
        query,
        currency,
        candidates,
      });
      res.json({ results });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Attraction search failed.';
      res.status(500).json({ error: message });
    }
  });

  // Floating AI Travel Assistant
  app.post('/api/assistant/chat', async (req, res) => {
    try {
      const { message, history, tripId } = req.body as {
        message: string;
        history: Array<{ role: 'user' | 'assistant'; content: string }>;
        tripId?: string;
      };
      const db = readWorkspace();
      const activeTrip = tripId ? db.trips.find((t) => t.id === tripId) : db.trips[0];
      const actualSpent = activeTrip
        ? db.expenses
            .filter((e) => e.tripId === activeTrip.id)
            .reduce((sum, e) => sum + e.convertedAmount, 0)
        : 0;

      const reply = await chatWithTravelAssistant({
        message,
        history: history || [],
        activeTrip,
        actualSpent,
      });
      res.json({ reply });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Assistant request failed.';
      res.status(500).json({ error: message });
    }
  });

  // Expenses CRUD
  app.post('/api/expenses', (req, res) => {
    const db = readWorkspace();
    const newExpense: Expense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...req.body,
    };
    db.expenses.unshift(newExpense);
    writeWorkspace(db);
    res.json(newExpense);
  });

  app.patch('/api/expenses/:id', (req, res) => {
    const db = readWorkspace();
    const idx = db.expenses.findIndex((e) => e.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Expense not found' });
    db.expenses[idx] = { ...db.expenses[idx], ...req.body };
    writeWorkspace(db);
    res.json(db.expenses[idx]);
  });

  app.delete('/api/expenses/:id', (req, res) => {
    const db = readWorkspace();
    db.expenses = db.expenses.filter((e) => e.id !== req.params.id);
    writeWorkspace(db);
    res.json({ ok: true });
  });

  // Saved Places CRUD
  app.post('/api/saved-places', (req, res) => {
    const db = readWorkspace();
    const place: SavedPlace = {
      id: `saved-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toISOString(),
      ...req.body,
    };
    db.savedPlaces.unshift(place);
    writeWorkspace(db);
    res.json(place);
  });

  app.delete('/api/saved-places/:id', (req, res) => {
    const db = readWorkspace();
    db.savedPlaces = db.savedPlaces.filter((p) => p.id !== req.params.id);
    writeWorkspace(db);
    res.json({ ok: true });
  });

  // Settings
  app.patch('/api/settings', (req, res) => {
    const db = readWorkspace();
    db.settings = { ...db.settings, ...req.body };
    writeWorkspace(db);
    res.json(db.settings);
  });

  // Vite middleware in dev, static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Wayfarer server listening on port ${port}`);
  });
}

startServer();
