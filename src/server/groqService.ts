import {
  Activity,
  AlternativeSuggestion,
  CurrencyCode,
  DayWeather,
  ExpenseCategory,
  TravelPreferences,
  Trip,
  TripDay,
} from '../types.js';
import { OpenTripMapPlace } from './openTripMapService.js';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured in environment secrets.');
  }
  return apiKey;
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

interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

async function callGroqChat(params: {
  messages: GroqChatMessage[];
  jsonMode?: boolean;
  temperature?: number;
  timeoutMs?: number;
}): Promise<string> {
  const apiKey = getGroqApiKey();
  const { messages, jsonMode = false, temperature = 0.4, timeoutMs = 30000 } = params;

  const body: Record<string, unknown> = {
    model: GROQ_MODEL,
    messages,
    temperature,
  };
  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  let response: Response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error('Groq API request timed out.');
    }
    throw new Error('Network error while contacting Groq API.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('Invalid Groq API key.');
  }
  if (response.status === 429) {
    throw new Error('Groq API rate limit exceeded. Please try again shortly.');
  }
  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as { error?: { message?: string; code?: string } };
      detail = errJson.error?.message ? `: ${errJson.error.message}` : '';
      if (
        response.status === 400 &&
        jsonMode &&
        (errJson.error?.code === 'json_validate_failed' ||
          detail.toLowerCase().includes('validate json'))
      ) {
        return callGroqChat({
          messages,
          jsonMode: false,
          temperature,
          timeoutMs,
        });
      }
    } catch {
      // ignore
    }
    throw new Error(`Groq API error (${response.status})${detail}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Groq API returned an empty response.');
  }
  return content;
}

function parseGroqJson<T>(raw: string, context: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Groq returned invalid JSON for ${context}.`);
  }
}

function matchCandidate(
  candidates: OpenTripMapPlace[],
  xid?: string,
  title?: string
): OpenTripMapPlace | undefined {
  if (xid) {
    const byXid = candidates.find((c) => c.xid === xid);
    if (byXid) return byXid;
  }
  if (title) {
    const norm = title.trim().toLowerCase();
    const byName = candidates.find((c) => c.name.trim().toLowerCase() === norm);
    if (byName) return byName;
  }
  return undefined;
}

export interface GeneratedDayPlan {
  dayNumber: number;
  activities: Array<{
    xid: string;
    timeSlot: string;
    title: string;
    description: string;
    category: ExpenseCategory;
    setting: 'Indoor' | 'Outdoor';
    durationHours: number;
    estimatedCost: number;
    locationName: string;
    coordinates?: { lat: number; lon: number };
    imageUrl?: string;
  }>;
}

export async function generateStructuredItinerary(params: {
  destination: string;
  country: string;
  days: Array<{ dayNumber: number; date: string; label: string; weather: DayWeather }>;
  totalBudget: number;
  currency: CurrencyCode;
  preferences: TravelPreferences;
  candidates: OpenTripMapPlace[];
}): Promise<GeneratedDayPlan[]> {
  const { destination, country, days, totalBudget, currency, preferences, candidates } = params;

  if (!candidates.length) {
    throw new Error(`No real attractions were found for ${destination} from OpenTripMap.`);
  }

  const weatherSummary = days
    .map(
      (d) =>
        `Day ${d.dayNumber} (${d.date}): ${d.weather.condition}, ${d.weather.tempC}°C, rain prob ${d.weather.rainProbability}%, wind ${d.weather.windSpeedKmh} km/h`
    )
    .join('\n');

  const candidateList = candidates
    .map((c) => {
      const desc = c.description ? ` | ${c.description.slice(0, 140)}` : '';
      const addr = c.address ? ` | Address: ${c.address}` : '';
      return `- xid: "${c.xid}" | name: "${c.name}" | setting: ${c.inferredSetting} | kinds: ${c.kinds.slice(0, 4).join(', ')}${addr}${desc}`;
    })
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

VERIFIED OPENTRIPMAP ATTRACTIONS (you MUST ONLY choose places from this list, using their exact "xid" and "name"):
${candidateList}

Requirements:
- Select 3 to 4 attractions per day from the VERIFIED OPENTRIPMAP ATTRACTIONS list above. Do NOT invent any new places or XIDs.
- Include accurate time slots (e.g. "09:00 AM", "12:30 PM", "03:30 PM", "07:00 PM").
- Classify each activity as "Indoor" or "Outdoor" (respect the candidate's setting when known).
- Provide realistic AI-estimated local costs in ${currency} so the total across all days fits comfortably within ${totalBudget} ${currency}.
- Return strictly valid JSON object with this exact structure:
{
  "days": [
    {
      "dayNumber": 1,
      "activities": [
        {
          "xid": "exact xid from list",
          "timeSlot": "09:00 AM",
          "title": "exact name from list",
          "description": "concise 1-2 sentence visitor description",
          "category": "Activities",
          "setting": "Indoor",
          "durationHours": 2,
          "estimatedCost": 500,
          "locationName": "address or neighborhood"
        }
      ]
    }
  ]
}`;

  const rawText = await callGroqChat({
    messages: [
      {
        role: 'system',
        content:
          'You are a senior destination concierge and travel logistics planner. Return strictly valid JSON matching the requested schema. Only use attractions from the provided OpenTripMap list.',
      },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    timeoutMs: 35000,
  });

  const parsed = parseGroqJson<{
    days?: Array<{
      dayNumber: number;
      activities?: Array<{
        xid?: string;
        timeSlot?: string;
        title?: string;
        description?: string;
        category?: string;
        setting?: string;
        durationHours?: number;
        estimatedCost?: number;
        locationName?: string;
      }>;
    }>;
  }>(rawText, 'itinerary generation');

  if (!Array.isArray(parsed.days)) {
    throw new Error('Groq itinerary response is missing the "days" array.');
  }

  return parsed.days.map((day) => {
    const verifiedActivities: GeneratedDayPlan['activities'] = [];
    for (const act of day.activities || []) {
      const candidate = matchCandidate(candidates, act.xid, act.title);
      if (!candidate) continue;

      const setting: 'Indoor' | 'Outdoor' =
        candidate.inferredSetting !== 'Unknown'
          ? candidate.inferredSetting
          : act.setting === 'Indoor'
            ? 'Indoor'
            : 'Outdoor';

      verifiedActivities.push({
        xid: candidate.xid,
        timeSlot: act.timeSlot || '10:00 AM',
        title: candidate.name,
        description: act.description || candidate.description || `Visit ${candidate.name} in ${destination}.`,
        category: normalizeCategory(act.category || 'Activities'),
        setting,
        durationHours: Number(act.durationHours) || 2,
        estimatedCost: Math.max(0, Math.round(Number(act.estimatedCost) || 0)),
        locationName: candidate.address || act.locationName || destination,
        coordinates: candidate.coordinates,
        imageUrl: candidate.imageUrl,
      });
    }

    return {
      dayNumber: day.dayNumber,
      activities: verifiedActivities,
    };
  });
}

export async function generateWeatherAlternatives(params: {
  destination: string;
  country: string;
  currency: CurrencyCode;
  dayNumber: number;
  weather: DayWeather;
  affectedActivity: Activity;
  interests: string[];
  indoorCandidates: OpenTripMapPlace[];
  excludeTitles?: string[];
}): Promise<AlternativeSuggestion[]> {
  const {
    destination,
    country,
    currency,
    dayNumber,
    weather,
    affectedActivity,
    interests,
    indoorCandidates,
    excludeTitles = [],
  } = params;

  const excludeSet = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));
  const available = indoorCandidates.filter(
    (c) => !excludeSet.has(c.name.trim().toLowerCase())
  );

  if (available.length === 0) {
    throw new Error(`No suitable indoor alternatives were found in ${destination} via OpenTripMap.`);
  }

  const candidateList = available
    .map((c) => {
      const desc = c.description ? ` | ${c.description.slice(0, 120)}` : '';
      return `- xid: "${c.xid}" | name: "${c.name}" | kinds: ${c.kinds.slice(0, 4).join(', ')}${desc}`;
    })
    .join('\n');

  const prompt = `Weather alert in ${destination}, ${country} on Day ${dayNumber}: ${weather.condition} (${weather.tempC}°C, ${weather.rainProbability}% rain probability, ${weather.windSpeedKmh} km/h wind).
The scheduled outdoor activity "${affectedActivity.title}" (${affectedActivity.category}, ${affectedActivity.durationHours}h, est. cost ${affectedActivity.estimatedCost} ${currency}) is disrupted.
Traveler interests: ${interests.join(', ') || 'Culture, Food, History'}.

VERIFIED INDOOR CANDIDATES FROM OPENTRIPMAP (you MUST ONLY choose from this list using exact "xid" and "name"):
${candidateList}

Choose up to 2 best indoor alternatives for the same time slot (${affectedActivity.timeSlot}).
Return strictly valid JSON object with this exact structure:
{
  "suggestions": [
    {
      "xid": "exact xid from list",
      "title": "exact name from list",
      "description": "concise description",
      "reason": "why this is a great weather-proof match",
      "category": "Activities",
      "durationHours": 2,
      "estimatedCost": 400
    }
  ]
}`;

  const rawText = await callGroqChat({
    messages: [
      {
        role: 'system',
        content:
          'You are an adaptive weather-intelligence travel planner. Return strictly valid JSON selecting only from the provided OpenTripMap indoor candidates.',
      },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    timeoutMs: 25000,
  });

  const parsed = parseGroqJson<{
    suggestions?: Array<{
      xid?: string;
      title?: string;
      description?: string;
      reason?: string;
      category?: string;
      durationHours?: number;
      estimatedCost?: number;
    }>;
  }>(rawText, 'weather alternatives');

  const results: AlternativeSuggestion[] = [];
  for (const item of (parsed.suggestions || []).slice(0, 2)) {
    const candidate = matchCandidate(available, item.xid, item.title);
    if (!candidate) continue;

    const cost = Math.max(0, Math.round(Number(item.estimatedCost) || 0));
    results.push({
      id: `sug-${Date.now()}-${results.length}-${Math.random().toString(36).slice(2, 6)}`,
      forActivityId: affectedActivity.id,
      forActivityTitle: affectedActivity.title,
      dayNumber,
      title: candidate.name,
      description: item.description || candidate.description || `Indoor visit to ${candidate.name}.`,
      reason: item.reason || `Sheltered indoor option during ${weather.condition.toLowerCase()}.`,
      category: normalizeCategory(item.category || 'Activities'),
      setting: 'Indoor',
      durationHours: Number(item.durationHours) || affectedActivity.durationHours,
      estimatedCost: cost,
      costDifference: cost - affectedActivity.estimatedCost,
      imageUrl: candidate.imageUrl,
      status: 'pending',
    });
  }

  if (results.length === 0) {
    throw new Error('Could not match any verified indoor alternatives from OpenTripMap.');
  }

  return results;
}

export async function searchDestinationAttractions(params: {
  destination: string;
  country?: string;
  query?: string;
  currency: CurrencyCode;
  candidates: OpenTripMapPlace[];
}) {
  const { destination, currency, candidates } = params;

  if (!candidates.length) {
    return [];
  }

  const candidateList = candidates
    .map((c) => {
      const desc = c.description ? ` | ${c.description.slice(0, 120)}` : '';
      return `- xid: "${c.xid}" | name: "${c.name}" | setting: ${c.inferredSetting} | kinds: ${c.kinds.slice(0, 4).join(', ')}${desc}`;
    })
    .join('\n');

  const prompt = `For these real OpenTripMap attractions in ${destination}, provide a concise visitor description, category (Food, Activities, Shopping, Transport, Accommodation, Miscellaneous), setting (Indoor or Outdoor), realistic durationHours, and AI-estimated cost in ${currency}.
Only include attractions from this list using their exact "xid" and "name":
${candidateList}

Return strictly valid JSON:
{
  "attractions": [
    {
      "xid": "exact xid",
      "title": "exact name",
      "description": "concise description",
      "category": "Activities",
      "setting": "Indoor",
      "durationHours": 2,
      "estimatedCost": 300
    }
  ]
}`;

  const rawText = await callGroqChat({
    messages: [
      {
        role: 'system',
        content: 'You are a travel data assistant. Return strictly valid JSON enriching only the provided OpenTripMap places.',
      },
      { role: 'user', content: prompt },
    ],
    jsonMode: true,
    timeoutMs: 25000,
  });

  const parsed = parseGroqJson<{
    attractions?: Array<{
      xid?: string;
      title?: string;
      description?: string;
      category?: string;
      setting?: string;
      durationHours?: number;
      estimatedCost?: number;
    }>;
  }>(rawText, 'attraction search');

  return candidates.map((c) => {
    const enriched = (parsed.attractions || []).find(
      (a) => a.xid === c.xid || a.title?.trim().toLowerCase() === c.name.trim().toLowerCase()
    );
    const setting: 'Indoor' | 'Outdoor' =
      c.inferredSetting !== 'Unknown'
        ? c.inferredSetting
        : enriched?.setting === 'Indoor'
          ? 'Indoor'
          : 'Outdoor';

    return {
      xid: c.xid,
      title: c.name,
      description:
        enriched?.description ||
        c.description ||
        `Explore ${c.name} in ${destination}.`,
      category: normalizeCategory(enriched?.category || 'Activities'),
      setting,
      durationHours: Number(enriched?.durationHours) || 2,
      estimatedCost: Math.max(0, Math.round(Number(enriched?.estimatedCost) || 0)),
      locationName: c.address || destination,
      coordinates: c.coordinates,
      imageUrl: c.imageUrl,
    };
  });
}

export async function chatWithTravelAssistant(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeTrip?: Trip;
  actualSpent?: number;
}) {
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

  const messages: GroqChatMessage[] = [
    {
      role: 'system',
      content:
        'You are Wanderly, a concise, practical AI travel command assistant. Reference the traveler’s real itinerary, weather alerts, and budget figures accurately. Keep responses focused and actionable (under 140 words unless asked for detail).',
    },
    {
      role: 'user',
      content: `Current trip context:\n${tripContext}`,
    },
    ...history.slice(-6).map((h) => ({
      role: h.role,
      content: h.content,
    })),
    {
      role: 'user',
      content: message,
    },
  ];

  return callGroqChat({ messages, jsonMode: false, timeoutMs: 25000 });
}
