export interface OpenTripMapPlace {
  xid: string;
  name: string;
  coordinates: { lat: number; lon: number };
  kinds: string[];
  rate?: number;
  description?: string;
  address?: string;
  website?: string;
  imageUrl?: string;
  inferredSetting: 'Indoor' | 'Outdoor' | 'Unknown';
}

const OPENTRIPMAP_BASE_URL = 'https://api.opentripmap.com/0.1/en/places';

const INDOOR_KIND_KEYWORDS = [
  'museums',
  'art_galleries',
  'theatres_and_entertainments',
  'cinemas',
  'aquariums',
  'planetariums',
  'libraries',
  'shopping_malls',
  'department_stores',
  'restaurants',
  'cafes',
  'bars',
  'pubs',
  'spas',
];

const OUTDOOR_KIND_KEYWORDS = [
  'parks',
  'gardens_and_parks',
  'beaches',
  'natural',
  'view_points',
  'mountains',
  'waterfalls',
  'lakes',
  'islands',
  'zoos',
  'botanical_gardens',
  'national_parks',
  'bridges',
  'squares',
];

function getOpenTripMapApiKey(): string {
  const apiKey = process.env.OPENTRIPMAP_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENTRIPMAP_API_KEY is not configured in environment secrets.');
  }
  return apiKey;
}

function classifySettingFromKinds(kinds: string[]): 'Indoor' | 'Outdoor' | 'Unknown' {
  const lower = kinds.map((k) => k.toLowerCase());
  const hasIndoor = lower.some((k) => INDOOR_KIND_KEYWORDS.some((kw) => k.includes(kw)));
  const hasOutdoor = lower.some((k) => OUTDOOR_KIND_KEYWORDS.some((kw) => k.includes(kw)));

  if (hasIndoor && !hasOutdoor) return 'Indoor';
  if (hasOutdoor && !hasIndoor) return 'Outdoor';
  return 'Unknown';
}

async function fetchOpenTripMapJson<T>(url: string, timeoutMs = 8000): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new Error('OpenTripMap API request timed out.');
    }
    throw new Error('Network error while contacting OpenTripMap API.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('Invalid OpenTripMap API key.');
  }
  if (response.status === 429) {
    throw new Error('OpenTripMap API rate limit exceeded. Please try again shortly.');
  }
  if (!response.ok) {
    throw new Error(`OpenTripMap API error (${response.status}).`);
  }

  return (await response.json()) as T;
}

interface RawRadiusPlace {
  xid?: string;
  name?: string;
  rate?: number;
  kinds?: string;
  point?: { lon?: number; lat?: number };
}

interface RawPlaceDetails {
  xid?: string;
  name?: string;
  rate?: number | string;
  kinds?: string;
  point?: { lon?: number; lat?: number };
  address?: {
    road?: string;
    house_number?: string;
    suburb?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  url?: string;
  preview?: { source?: string };
  wikipedia_extracts?: { text?: string };
  info?: { descr?: string };
}

function formatAddress(addr?: RawPlaceDetails['address']): string | undefined {
  if (!addr) return undefined;
  const parts = [
    [addr.house_number, addr.road].filter(Boolean).join(' '),
    addr.suburb,
    addr.city,
    addr.state,
    addr.country,
  ].filter((p) => Boolean(p && p.trim()));
  return parts.length > 0 ? parts.join(', ') : undefined;
}

export async function getOpenTripMapPlaceDetails(xid: string): Promise<OpenTripMapPlace | null> {
  const apiKey = getOpenTripMapApiKey();
  const url = `${OPENTRIPMAP_BASE_URL}/xid/${encodeURIComponent(xid)}?apikey=${encodeURIComponent(apiKey)}`;
  const raw = await fetchOpenTripMapJson<RawPlaceDetails>(url, 6000);

  if (!raw.xid || !raw.name || raw.point?.lat === undefined || raw.point?.lon === undefined) {
    return null;
  }

  const kinds = raw.kinds ? raw.kinds.split(',').map((k) => k.trim()).filter(Boolean) : [];
  const description = raw.wikipedia_extracts?.text?.trim() || raw.info?.descr?.trim() || undefined;

  return {
    xid: raw.xid,
    name: raw.name.trim(),
    coordinates: { lat: raw.point.lat, lon: raw.point.lon },
    kinds,
    rate: typeof raw.rate === 'number' ? raw.rate : undefined,
    description,
    address: formatAddress(raw.address),
    website: raw.url?.trim() || undefined,
    imageUrl: raw.preview?.source?.trim() || undefined,
    inferredSetting: classifySettingFromKinds(kinds),
  };
}

export async function searchOpenTripMapAttractions(params: {
  destination: string;
  country?: string;
  lat: number;
  lon: number;
  query?: string;
  limit?: number;
  kinds?: string;
}): Promise<OpenTripMapPlace[]> {
  const apiKey = getOpenTripMapApiKey();
  const { lat, lon, query, limit = 15, kinds } = params;

  const fetchList = async (radiusMeters: number, rate?: number): Promise<RawRadiusPlace[]> => {
    const qs = new URLSearchParams({
      radius: String(radiusMeters),
      lon: String(lon),
      lat: String(lat),
      limit: String(Math.min(50, Math.max(limit * 2, 20))),
      format: 'json',
      apikey: apiKey,
    });
    if (kinds) qs.set('kinds', kinds);
    if (rate !== undefined) qs.set('rate', String(rate));

    if (query && query.trim()) {
      qs.set('name', query.trim());
      return fetchOpenTripMapJson<RawRadiusPlace[]>(`${OPENTRIPMAP_BASE_URL}/autosuggest?${qs.toString()}`);
    }
    return fetchOpenTripMapJson<RawRadiusPlace[]>(`${OPENTRIPMAP_BASE_URL}/radius?${qs.toString()}`);
  };

  let rawCandidates = await fetchList(15000, kinds ? undefined : 2);
  if (rawCandidates.length < Math.min(6, limit)) {
    const broader = await fetchList(30000);
    const seen = new Set(rawCandidates.map((c) => c.xid));
    for (const item of broader) {
      if (item.xid && !seen.has(item.xid)) {
        rawCandidates.push(item);
        seen.add(item.xid);
      }
    }
  }

  const named = rawCandidates.filter(
    (c): c is Required<Pick<RawRadiusPlace, 'xid' | 'name' | 'point'>> & RawRadiusPlace =>
      Boolean(c.xid && c.name && c.name.trim() && c.point?.lat !== undefined && c.point?.lon !== undefined)
  );

  // Deduplicate by normalized name
  const uniqueByName: typeof named = [];
  const seenNames = new Set<string>();
  for (const item of named) {
    const key = item.name.trim().toLowerCase();
    if (!seenNames.has(key)) {
      seenNames.add(key);
      uniqueByName.push(item);
    }
  }

  const selected = uniqueByName.slice(0, limit);
  const detailsResults = await Promise.allSettled(
    selected.map((item) => getOpenTripMapPlaceDetails(item.xid))
  );

  const places: OpenTripMapPlace[] = [];
  for (let i = 0; i < selected.length; i++) {
    const base = selected[i];
    const detail = detailsResults[i];
    if (detail.status === 'fulfilled' && detail.value) {
      places.push(detail.value);
    } else {
      const baseKinds = base.kinds ? base.kinds.split(',').map((k) => k.trim()).filter(Boolean) : [];
      places.push({
        xid: base.xid,
        name: base.name.trim(),
        coordinates: { lat: base.point.lat!, lon: base.point.lon! },
        kinds: baseKinds,
        rate: base.rate,
        inferredSetting: classifySettingFromKinds(baseKinds),
      });
    }
  }

  return places;
}
