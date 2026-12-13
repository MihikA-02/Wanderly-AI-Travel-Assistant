import { AppPage, Trip } from '../types';

export const ROUTES = {
  landing: '/',
  howItWorks: '/how-it-works',
  login: '/login',
  authCallback: '/auth/callback',
  dashboard: '/dashboard',
  plan: '/plan',
  trips: '/trips',
  tripDetails: '/trips/:id',
  weather: '/weather',
  budget: '/budget',
  saved: '/saved',
  profile: '/profile',
} as const;

export function tripDetailsPath(tripId: string): string {
  return `/trips/${encodeURIComponent(tripId)}`;
}

export function pageToPath(page: AppPage, activeTripId?: string): string {
  switch (page) {
    case 'landing':
      return ROUTES.landing;
    case 'how-it-works':
      return ROUTES.howItWorks;
    case 'overview':
      return ROUTES.dashboard;
    case 'create-trip':
      return ROUTES.plan;
    case 'trips':
      return ROUTES.trips;
    case 'trip-details':
      return activeTripId ? tripDetailsPath(activeTripId) : ROUTES.trips;
    case 'weather':
      return ROUTES.weather;
    case 'budget':
      return ROUTES.budget;
    case 'saved':
      return ROUTES.saved;
    case 'settings':
      return ROUTES.profile;
    default:
      return ROUTES.dashboard;
  }
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface RouteMeta {
  breadcrumbs: BreadcrumbItem[];
  backTo?: string;
  backLabel?: string;
}

export function getRouteMeta(pathname: string, activeTrip?: Trip): RouteMeta {
  if (pathname === ROUTES.dashboard) {
    return { breadcrumbs: [{ label: 'Dashboard' }] };
  }
  if (pathname === ROUTES.plan) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'Plan a Trip' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }
  if (pathname === ROUTES.trips) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'My Trips' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }
  if (pathname.startsWith('/trips/')) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'My Trips', to: ROUTES.trips },
        { label: activeTrip ? `${activeTrip.destination}, ${activeTrip.country}` : 'Trip Details' },
      ],
      backTo: ROUTES.trips,
      backLabel: 'My Trips',
    };
  }
  if (pathname === ROUTES.weather) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'Weather Intelligence' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }
  if (pathname === ROUTES.budget) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'Budget & Expenses' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }
  if (pathname === ROUTES.saved) {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'Saved Places' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }
  if (pathname === ROUTES.profile || pathname === '/settings') {
    return {
      breadcrumbs: [
        { label: 'Dashboard', to: ROUTES.dashboard },
        { label: 'Profile & Settings' },
      ],
      backTo: ROUTES.dashboard,
      backLabel: 'Dashboard',
    };
  }

  return { breadcrumbs: [{ label: 'Wayfarer' }] };
}
