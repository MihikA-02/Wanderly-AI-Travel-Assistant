import { GoogleGenAI, Type } from '@google/genai';
import {
  Activity,
  AlternativeSuggestion,
  CurrencyCode,
  DayWeather,
  ExpenseCategory,
  TravelPreferences,
  Trip,
  TripDay,
} from '../types';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeCategory(cat: string): ExpenseCategory {
  const allowed: ExpenseCategory[] = [
    'Food',
    'Transport',
    'Activities',
    'Shopping',
    'Accommodation',
    'Miscellaneous',
  ];
  const found = allowed.find((c) => c.toLowerCase() === String(cat).toLowerCase());
  return found ?? 'Activities';
}

export interface GeneratedDayPlan {
  dayNumber: number;
  activities: Array<{
    timeSlot: string;
    title: string;
    description: string;
    category: ExpenseCategory;
    setting: 'Indoor' | 'Outdoor';
    durationHours: number;
    estimatedCost: number;
    locationName: string;
  }>;
}

export async function generateStructuredItinerary(params: {
  destination: string;
  country: string;
  days: Array<{ dayNumber: number; date: string; label: string; weather: DayWeather }>;
  totalBudget: number;
  currency: CurrencyCode;
  preferences: TravelPreferences;
}): Promise<GeneratedDayPlan[]> {
  const ai = getAiClient();
  const { destination, country, days, totalBudget, currency, preferences } = params;

  const weatherSummary = days
    .map(
      (d) =>
        `Day ${d.dayNumber} (${d.date}): ${d.weather.condition}, ${d.weather.tempC}°C, rain prob ${d.weather.rainProbability}%, wind ${d.weather.windSpeedKmh} km/h`
    )
    .join('\n');

  const prompt = `Create a realistic, well-paced ${days.length}-day travel itinerary for ${destination}, ${country}.
Total trip budget: ${totalBudget} ${currency}.
Traveler profile:
- Style: ${preferences.travelStyle}
- Interests: ${preferences.interests.join(', ') || 'Culture, Food, Sightseeing'}
- Activity level: ${preferences.activityLevel}
- Group type: ${preferences.groupType}
- Preferred setting: ${preferences.preferredActivities}

Daily weather context:
${weatherSummary}

Requirements:
- Provide 3 to 4 real, specific attractions/restaurants/experiences per day in ${destination}, ${country}.
- Include accurate time slots (e.g. "09:00 AM", "12:30 PM", "03:30 PM", "07:00 PM").
- Classify each activity accurately as "Indoor" or "Outdoor".
- Provide realistic local estimated costs in ${currency} so the total across all days fits comfortably within ${totalBudget} ${currency}.
- Use real neighborhood/location names in ${destination}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a senior destination concierge and travel logistics planner. Return strictly valid JSON matching the schema with authentic places and realistic pricing.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            dayNumber: { type: Type.INTEGER },
            activities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeSlot: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  category: { type: Type.STRING },
                  setting: { type: Type.STRING },
                  durationHours: { type: Type.NUMBER },
                  estimatedCost: { type: Type.NUMBER },
                  locationName: { type: Type.STRING },
                },
                required: [
                  'timeSlot',
                  'title',
                  'description',
                  'category',
                  'setting',
                  'durationHours',
                  'estimatedCost',
                  'locationName',
                ],
              },
            },
          },
          required: ['dayNumber', 'activities'],
        },
      },
    },
  });

  const raw = JSON.parse((response.text ?? '[]').trim()) as Array<{
    dayNumber: number;
    activities: Array<{
      timeSlot: string;
      title: string;
      description: string;
      category: string;
      setting: string;
      durationHours: number;
      estimatedCost: number;
      locationName: string;
    }>;
  }>;

  return raw.map((day) => ({
    dayNumber: day.dayNumber,
    activities: (day.activities || []).map((act) => ({
      timeSlot: act.timeSlot || '10:00 AM',
      title: act.title,
      description: act.description,
      category: normalizeCategory(act.category),
      setting: act.setting === 'Indoor' ? 'Indoor' : 'Outdoor',
      durationHours: Number(act.durationHours) || 2,
      estimatedCost: Math.max(0, Math.round(Number(act.estimatedCost) || 0)),
      locationName: act.locationName || destination,
    })),
  }));
}

export async function generateWeatherAlternatives(params: {
  destination: string;
  country: string;
  currency: CurrencyCode;
  dayNumber: number;
  weather: DayWeather;
  affectedActivity: Activity;
  interests: string[];
  excludeTitles?: string[];
}): Promise<AlternativeSuggestion[]> {
  const ai = getAiClient();
  const { destination, country, currency, dayNumber, weather, affectedActivity, interests, excludeTitles = [] } =
    params;

  const prompt = `Weather alert in ${destination}, ${country} on Day ${dayNumber}: ${weather.condition} (${weather.tempC}°C, ${weather.rainProbability}% rain probability, ${weather.windSpeedKmh} km/h wind).
The scheduled outdoor activity "${affectedActivity.title}" (${affectedActivity.category}, ${affectedActivity.durationHours}h, est. cost ${affectedActivity.estimatedCost} ${currency}) is disrupted.
Traveler interests: ${interests.join(', ') || 'Culture, Food, History'}.
${excludeTitles.length ? `Do NOT suggest these already-seen places: ${excludeTitles.join(', ')}.` : ''}

Suggest 2 realistic, sheltered INDOOR alternative attractions or experiences in ${destination}, ${country} for that same time slot (${affectedActivity.timeSlot}).
Provide clear reasoning why each is a great weather-proof match, realistic duration, and estimated cost in ${currency}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an adaptive weather-intelligence travel planner. Recommend real indoor venues in the destination city.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            reason: { type: Type.STRING },
            category: { type: Type.STRING },
            durationHours: { type: Type.NUMBER },
            estimatedCost: { type: Type.NUMBER },
          },
          required: ['title', 'description', 'reason', 'category', 'durationHours', 'estimatedCost'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
    title: string;
    description: string;
    reason: string;
    category: string;
    durationHours: number;
    estimatedCost: number;
  }>;

  return parsed.slice(0, 2).map((item, idx) => {
    const cost = Math.max(0, Math.round(Number(item.estimatedCost) || 0));
    return {
      id: `sug-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      forActivityId: affectedActivity.id,
      forActivityTitle: affectedActivity.title,
      dayNumber,
      title: item.title,
      description: item.description,
      reason: item.reason,
      category: normalizeCategory(item.category),
      setting: 'Indoor',
      durationHours: Number(item.durationHours) || affectedActivity.durationHours,
      estimatedCost: cost,
      costDifference: cost - affectedActivity.estimatedCost,
      status: 'pending',
    };
  });
}

export async function searchDestinationAttractions(params: {
  destination: string;
  country?: string;
  query?: string;
  currency: CurrencyCode;
}) {
  const ai = getAiClient();
  const { destination, country, query, currency } = params;

  const prompt = `Find 6 notable real attractions, museums, markets, or culinary venues in ${destination}${country ? `, ${country}` : ''}${query ? ` matching "${query}"` : ''}.
Include indoor/outdoor classification, realistic duration in hours, category (Food, Activities, Shopping, Transport, Accommodation, Miscellaneous), and estimated cost in ${currency}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            category: { type: Type.STRING },
            setting: { type: Type.STRING },
            durationHours: { type: Type.NUMBER },
            estimatedCost: { type: Type.NUMBER },
            locationName: { type: Type.STRING },
          },
          required: ['title', 'description', 'category', 'setting', 'durationHours', 'estimatedCost', 'locationName'],
        },
      },
    },
  });

  const raw = JSON.parse((response.text ?? '[]').trim()) as Array<{
    title: string;
    description: string;
    category: string;
    setting: string;
    durationHours: number;
    estimatedCost: number;
    locationName: string;
  }>;

  return raw.map((item) => ({
    title: item.title,
    description: item.description,
    category: normalizeCategory(item.category),
    setting: item.setting === 'Indoor' ? ('Indoor' as const) : ('Outdoor' as const),
    durationHours: Number(item.durationHours) || 2,
    estimatedCost: Math.max(0, Math.round(Number(item.estimatedCost) || 0)),
    locationName: item.locationName || destination,
  }));
}

export async function chatWithTravelAssistant(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeTrip?: Trip;
  actualSpent?: number;
}) {
  const ai = getAiClient();
  const { message, history, activeTrip, actualSpent = 0 } = params;

  let tripContext = 'No active trip selected yet.';
  if (activeTrip) {
    const plannedTotal = activeTrip.days.reduce(
      (sum, d) => sum + d.activities.reduce((s, a) => s + a.estimatedCost, 0),
      0
    );
    const alerts = activeTrip.days
      .filter((d) => d.weather.status !== 'Good')
      .map((d) => `Day ${d.dayNumber} (${d.label}): ${d.weather.condition}, ${d.weather.rainProbability}% rain`)
      .join('; ');
    const scheduleSummary = activeTrip.days
      .map(
        (d: TripDay) =>
          `Day ${d.dayNumber} (${d.label}, ${d.weather.condition} ${d.weather.tempC}°C): ` +
          d.activities.map((a) => `${a.timeSlot} ${a.title} [${a.setting}, ${a.estimatedCost} ${activeTrip.currency}]`).join(', ')
      )
      .join('\n');

    tripContext = `Active Trip: ${activeTrip.destination}, ${activeTrip.country} (${activeTrip.startDate} to ${activeTrip.endDate})
Total Budget: ${activeTrip.totalBudget} ${activeTrip.currency} | Planned Activities Total: ${plannedTotal} ${activeTrip.currency} | Actual Logged Expenses: ${actualSpent} ${activeTrip.currency}
Weather Alerts: ${alerts || 'None'}
Pending AI Replacements: ${activeTrip.suggestions.filter((s) => s.status === 'pending').length}
Itinerary:\n${scheduleSummary}`;
  }

  const recentHistory = history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Traveler' : 'Wayfarer'}: ${h.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${tripContext}\n\nConversation so far:\n${recentHistory}\n\nTraveler: ${message}`,
    config: {
      systemInstruction:
        'You are Wayfarer, a concise, practical AI travel command assistant. Reference the traveler’s real itinerary, weather alerts, and budget figures accurately. Keep responses focused and actionable (under 140 words unless asked for detail).',
    },
  });

  return response.text ?? 'I could not generate a response right now.';
}
