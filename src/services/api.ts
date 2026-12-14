import { supabase } from '../lib/supabase';
import {
  Activity,
  CurrencyCode,
  Expense,
  SavedPlace,
  TravelPreferences,
  Trip,
  WorkspaceData,
  WorkspaceSettings,
} from '../types';

export interface DestinationCandidate {
  name: string;
  country: string;
  timezone: string;
  lat: number;
  lon: number;
}

export interface AttractionSearchResult {
  xid?: string;
  title: string;
  description: string;
  category: Activity['category'];
  setting: Activity['setting'];
  durationHours: number;
  estimatedCost: number;
  locationName: string;
  coordinates?: { lat: number; lon: number };
  imageUrl?: string;
}

async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers.set('Authorization', `Bearer ${session.access_token}`);
    }
  }
  return fetch(input, { ...init, headers });
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  async getWorkspace(): Promise<WorkspaceData> {
    const res = await authFetch('/api/workspace');
    return handleJson<WorkspaceData>(res);
  },

  async resetWorkspace(): Promise<WorkspaceData> {
    const res = await authFetch('/api/workspace/reset', { method: 'POST' });
    return handleJson<WorkspaceData>(res);
  },

  async searchDestinations(query: string): Promise<DestinationCandidate[]> {
    const res = await authFetch(`/api/destinations/search?q=${encodeURIComponent(query)}`);
    const data = await handleJson<{ results: DestinationCandidate[] }>(res);
    return data.results;
  },

  async previewWeather(params: {
    lat: number;
    lon: number;
    startDate: string;
    endDate: string;
  }): Promise<{ forecastAvailable: boolean; days: Trip['days'][number]['weather'][] }> {
    const qs = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      startDate: params.startDate,
      endDate: params.endDate,
    });
    const res = await authFetch(`/api/weather/preview?${qs.toString()}`);
    return handleJson(res);
  },

  async generateTripStream(
    payload: {
      destination: string;
      country: string;
      timezone: string;
      coordinates: { lat: number; lon: number };
      startDate: string;
      endDate: string;
      totalBudget: number;
      currency: CurrencyCode;
      preferences: TravelPreferences;
    },
    onStage: (stage: string, message: string) => void
  ): Promise<Trip> {
    const res = await authFetch('/api/trips/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok || !res.body) {
      throw new Error('Failed to start AI trip generation stream.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let generatedTrip: Trip | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const chunk of chunks) {
        const line = chunk.trim();
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        const event = JSON.parse(jsonStr) as {
          stage: string;
          message?: string;
          trip?: Trip;
          error?: string;
        };
        if (event.stage === 'error') {
          throw new Error(event.error || 'Trip generation failed.');
        }
        if (event.stage === 'complete' && event.trip) {
          generatedTrip = event.trip;
        } else if (event.message) {
          onStage(event.stage, event.message);
        }
      }
    }

    if (!generatedTrip) {
      throw new Error('Generation ended before completing itinerary.');
    }
    return generatedTrip;
  },

  async regenerateTrip(tripId: string): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}/regenerate`, { method: 'POST' });
    return handleJson<Trip>(res);
  },

  async updateTrip(tripId: string, patch: Partial<Trip>): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return handleJson<Trip>(res);
  },

  async deleteTrip(tripId: string): Promise<void> {
    const res = await authFetch(`/api/trips/${tripId}`, { method: 'DELETE' });
    await handleJson(res);
  },

  async addActivity(tripId: string, dayNumber: number, activity: Omit<Activity, 'id' | 'completed'>): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}/days/${dayNumber}/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activity),
    });
    return handleJson<Trip>(res);
  },

  async updateActivity(
    tripId: string,
    dayNumber: number,
    activityId: string,
    patch: Partial<Activity>
  ): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}/days/${dayNumber}/activities/${activityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return handleJson<Trip>(res);
  },

  async deleteActivity(tripId: string, dayNumber: number, activityId: string): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}/days/${dayNumber}/activities/${activityId}`, {
      method: 'DELETE',
    });
    return handleJson<Trip>(res);
  },

  async reorderActivities(tripId: string, dayNumber: number, orderedIds: string[]): Promise<Trip> {
    const res = await authFetch(`/api/trips/${tripId}/days/${dayNumber}/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    });
    return handleJson<Trip>(res);
  },

  async generateAlternative(tripId: string, dayNumber: number, activityId: string): Promise<Trip> {
    const res = await authFetch('/api/weather/alternatives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tripId, dayNumber, activityId }),
    });
    return handleJson<Trip>(res);
  },

  async replanTrip(
    tripId: string,
    payload: { action: 'accept' | 'reject' | 'accept-all'; suggestionId?: string; dayNumber?: number }
  ): Promise<{ trip: Trip; updatedDays: number[] }> {
    const res = await authFetch(`/api/trips/${tripId}/replan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson(res);
  },

  async searchAttractions(params: {
    destination: string;
    country?: string;
    query?: string;
    currency: CurrencyCode;
  }): Promise<AttractionSearchResult[]> {
    const res = await authFetch('/api/attractions/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await handleJson<{ results: AttractionSearchResult[] }>(res);
    return data.results;
  },

  async createExpense(expense: Omit<Expense, 'id'>): Promise<Expense> {
    const res = await authFetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    });
    return handleJson<Expense>(res);
  },

  async updateExpense(id: string, patch: Partial<Expense>): Promise<Expense> {
    const res = await authFetch(`/api/expenses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return handleJson<Expense>(res);
  },

  async deleteExpense(id: string): Promise<void> {
    const res = await authFetch(`/api/expenses/${id}`, { method: 'DELETE' });
    await handleJson(res);
  },

  async createSavedPlace(place: Omit<SavedPlace, 'id' | 'savedAt'>): Promise<SavedPlace> {
    const res = await authFetch('/api/saved-places', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    });
    return handleJson<SavedPlace>(res);
  },

  async deleteSavedPlace(id: string): Promise<void> {
    const res = await authFetch(`/api/saved-places/${id}`, { method: 'DELETE' });
    await handleJson(res);
  },

  async updateSettings(patch: Partial<WorkspaceSettings>): Promise<WorkspaceSettings> {
    const res = await authFetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return handleJson<WorkspaceSettings>(res);
  },

  async chatAssistant(params: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    tripId?: string;
  }): Promise<string> {
    const res = await authFetch('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await handleJson<{ reply: string }>(res);
    return data.reply;
  },
};
