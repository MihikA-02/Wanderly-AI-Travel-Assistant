export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export type ExpenseCategory =
  | 'Food'
  | 'Transport'
  | 'Activities'
  | 'Shopping'
  | 'Accommodation'
  | 'Miscellaneous';

export type ActivitySetting = 'Indoor' | 'Outdoor';

export type TravelStyle = 'Relaxed' | 'Balanced' | 'Adventure';
export type ActivityLevel = 'Low' | 'Moderate' | 'High';
export type GroupType = 'Solo' | 'Couple' | 'Friends' | 'Family';
export type PreferredSetting = 'Indoor' | 'Outdoor' | 'Both';

export interface TravelPreferences {
  travelStyle: TravelStyle;
  interests: string[];
  activityLevel: ActivityLevel;
  groupType: GroupType;
  preferredActivities: PreferredSetting;
}

export interface Activity {
  id: string;
  timeSlot: string; // e.g., "09:00 AM"
  title: string;
  description: string;
  category: ExpenseCategory;
  setting: ActivitySetting;
  durationHours: number;
  estimatedCost: number;
  completed: boolean;
  notes?: string;
  locationName?: string;
  imageUrl?: string;
  replacedFromTitle?: string;
}

export interface DayWeather {
  condition: string; // Sunny, Partly cloudy, Cloudy, Rain, Heavy rain, Thunderstorm
  tempC: number;
  rainProbability: number; // 0-100
  windSpeedKmh: number;
  status: 'Good' | 'Advisory' | 'Alert';
  warningMessage?: string;
}

export interface TripDay {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  label: string; // e.g., "20 Dec"
  weather: DayWeather;
  activities: Activity[];
}

export interface AlternativeSuggestion {
  id: string;
  forActivityId: string;
  forActivityTitle: string;
  dayNumber: number;
  title: string;
  description: string;
  reason: string;
  category: ExpenseCategory;
  setting: ActivitySetting;
  durationHours: number;
  estimatedCost: number;
  costDifference: number; // positive = more expensive, negative = savings
  imageUrl?: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface Trip {
  id: string;
  destination: string;
  country: string;
  timezone: string;
  coordinates: { lat: number; lon: number };
  coverImage: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalBudget: number;
  currency: CurrencyCode;
  preferences: TravelPreferences;
  days: TripDay[];
  suggestions: AlternativeSuggestion[];
  createdAt: string;
}

export interface Expense {
  id: string;
  tripId: string;
  description: string;
  originalAmount: number;
  originalCurrency: CurrencyCode;
  convertedAmount: number;
  baseCurrency: CurrencyCode;
  exchangeRate: number;
  conversionDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  notes?: string;
}

export interface SavedPlace {
  id: string;
  title: string;
  destination: string;
  country: string;
  category: ExpenseCategory;
  setting: ActivitySetting;
  estimatedCost: number;
  currency: CurrencyCode;
  durationHours: number;
  description: string;
  imageUrl?: string;
  savedAt: string;
}

export interface WorkspaceSettings {
  homeCurrency: CurrencyCode;
  defaultBudgetCurrency: CurrencyCode;
  temperatureUnit: 'C' | 'F';
  theme: 'dark' | 'light' | 'system';
  defaultPreferences: TravelPreferences;
  notifications: {
    weatherAlerts: boolean;
    budgetThreshold: boolean;
    itineraryReminders: boolean;
  };
}

export interface WorkspaceData {
  trips: Trip[];
  expenses: Expense[];
  savedPlaces: SavedPlace[];
  settings: WorkspaceSettings;
}

export type AppPage =
  | 'landing'
  | 'how-it-works'
  | 'overview'
  | 'trips'
  | 'create-trip'
  | 'trip-details'
  | 'weather'
  | 'budget'
  | 'saved'
  | 'settings';
