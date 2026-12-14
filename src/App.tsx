import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api } from './services/api';
import { supabase } from './lib/supabase';
import {
  Activity,
  AppPage,
  Expense,
  SavedPlace,
  Trip,
  WorkspaceData,
  WorkspaceSettings,
} from './types';
import { pageToPath, ROUTES, tripDetailsPath } from './utils/routes';
import { useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { MainLayout } from './components/layout/MainLayout';
import { ToastContainer, ToastItem } from './components/common/ToastContainer';
import { AIAssistant } from './components/common/AIAssistant';
import { Landing } from './pages/Landing';
import { HowItWorks } from './pages/HowItWorks';
import { Login } from './pages/Login';
import { AuthCallback } from './pages/AuthCallback';
import { Dashboard } from './pages/Dashboard';
import { MyTrips } from './pages/MyTrips';
import { CreateTrip } from './pages/CreateTrip';
import { TripDetails } from './pages/TripDetails';
import { WeatherIntelligence } from './pages/WeatherIntelligence';
import { BudgetTracker } from './pages/BudgetTracker';
import { SavedPlaces } from './pages/SavedPlaces';
import { Settings } from './pages/Settings';

interface WorkspaceShellProps {
  workspace: WorkspaceData | null;
  loading: boolean;
  loadError: string;
  activeTripId: string;
  onSelectTrip: (tripId: string) => void;
  alertCount: number;
  activeTrip: Trip | undefined;
}

const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  workspace,
  loading,
  loadError,
  activeTripId,
  onSelectTrip,
  alertCount,
  activeTrip,
}) => {
  if (loading || !workspace) {
    return (
      <div className="min-h-screen bg-[#080D16] text-slate-200 p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          {loadError ? (
            <div className="rounded-2xl border border-[#F97066]/40 bg-[#F97066]/10 p-6">
              <p className="font-semibold text-[#F97066]">Workspace unavailable</p>
              <p className="text-sm text-slate-300 mt-1">{loadError}</p>
            </div>
          ) : (
            <>
              <div className="h-8 w-64 rounded-xl bg-white/[0.06] animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 rounded-[18px] bg-white/[0.05] animate-pulse" />
                ))}
              </div>
              <div className="h-72 rounded-[18px] bg-white/[0.05] animate-pulse" />
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <MainLayout
        trips={workspace.trips}
        activeTripId={activeTrip?.id || ''}
        onSelectTrip={onSelectTrip}
        alertCount={alertCount}
      >
        <Outlet />
      </MainLayout>
      <AIAssistant activeTrip={activeTrip} />
    </>
  );
};

interface TripDetailsRouteProps {
  trips: Trip[];
  settings: WorkspaceSettings;
  onSelectTrip: (tripId: string) => void;
  onTripUpdated: (trip: Trip) => void;
  onSavePlace: (activity: Activity, trip: Trip) => Promise<void>;
  onNavigate: (page: AppPage, tripId?: string) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

const TripDetailsRoute: React.FC<TripDetailsRouteProps> = ({
  trips,
  settings,
  onSelectTrip,
  onTripUpdated,
  onSavePlace,
  onNavigate,
  onToast,
}) => {
  const { id } = useParams<{ id: string }>();
  const matchedTrip = id ? trips.find((t) => t.id === id) : trips[0];

  useEffect(() => {
    if (matchedTrip && id) {
      onSelectTrip(matchedTrip.id);
    }
  }, [id, matchedTrip, onSelectTrip]);

  return (
    <TripDetails
      trip={matchedTrip}
      settings={settings}
      onTripUpdated={onTripUpdated}
      onSavePlace={onSavePlace}
      onNavigate={onNavigate}
      onToast={onToast}
    />
  );
};

export default function App() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [activeTripId, setActiveTripId] = useState<string>('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = (
    type: 'success' | 'warning' | 'error',
    title: string,
    description?: string
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setWorkspace(null);
      setActiveTripId('');
      setLoadError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    api
      .getWorkspace()
      .then((data) => {
        if (cancelled) return;
        setWorkspace(data);
        if (data.trips.length > 0) {
          setActiveTripId((prev) => prev || data.trips[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load workspace.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  // Live Supabase Realtime sync across tabs/devices for the signed-in user
  useEffect(() => {
    if (!user || !supabase) return;

    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        api
          .getWorkspace()
          .then((data) => setWorkspace(data))
          .catch(() => {
            // Ignore transient background refresh errors
          });
      }, 350);
    };

    const channel = supabase
      .channel(`wanderly-realtime-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trips', filter: `user_id=eq.${user.id}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'activities', filter: `user_id=eq.${user.id}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses', filter: `user_id=eq.${user.id}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_places', filter: `user_id=eq.${user.id}` },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      supabase?.removeChannel(channel);
    };
  }, [user]);

  // Apply theme class cleanly to <html>
  useEffect(() => {
    const theme = workspace?.settings.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    }
  }, [workspace?.settings.theme]);

  const activeTrip = workspace
    ? workspace.trips.find((t) => t.id === activeTripId) || workspace.trips[0]
    : undefined;

  const pendingWeatherAlertCount = workspace
    ? workspace.trips.reduce(
        (sum, t) => sum + t.suggestions.filter((s) => s.status === 'pending').length,
        0
      )
    : 0;

  const handleNavigate = (page: AppPage, tripId?: string) => {
    const targetTripId = tripId ?? activeTrip?.id;
    if (tripId) {
      setActiveTripId(tripId);
    }
    navigate(pageToPath(page, targetTripId));
  };

  const handleTripUpdated = (updated: Trip) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            trips: prev.trips.map((t) => (t.id === updated.id ? updated : t)),
          }
        : prev
    );
  };

  const handleTripCreated = (created: Trip) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            trips: [created, ...prev.trips],
          }
        : prev
    );
    setActiveTripId(created.id);
    navigate(tripDetailsPath(created.id));
    addToast('success', `${created.destination} itinerary ready`, 'Generated and saved to your workspace.');
  };

  const handleDeleteTrip = async (tripId: string) => {
    try {
      await api.deleteTrip(tripId);
      setWorkspace((prev) => {
        if (!prev) return prev;
        const nextTrips = prev.trips.filter((t) => t.id !== tripId);
        if (activeTripId === tripId) {
          setActiveTripId(nextTrips[0]?.id || '');
        }
        return {
          ...prev,
          trips: nextTrips,
          expenses: prev.expenses.filter((e) => e.tripId !== tripId),
        };
      });
      addToast('success', 'Trip deleted', 'Removed trip and associated expenses.');
    } catch {
      addToast('error', 'Delete failed', 'Could not delete trip.');
    }
  };

  const handleSavePlaceFromActivity = async (activity: Activity, trip: Trip) => {
    try {
      const created = await api.createSavedPlace({
        title: activity.title,
        destination: trip.destination,
        country: trip.country,
        category: activity.category,
        setting: activity.setting,
        estimatedCost: activity.estimatedCost,
        currency: trip.currency,
        durationHours: activity.durationHours,
        description: activity.description,
        imageUrl: activity.imageUrl,
      });
      setWorkspace((prev) =>
        prev ? { ...prev, savedPlaces: [created, ...prev.savedPlaces] } : prev
      );
      addToast('success', 'Saved to wishlist', `${activity.title} added to Saved Places.`);
    } catch {
      addToast('error', 'Save failed', 'Could not save place.');
    }
  };

  const handleExpenseCreated = (expense: Expense) => {
    setWorkspace((prev) =>
      prev ? { ...prev, expenses: [expense, ...prev.expenses] } : prev
    );
  };

  const handleExpenseUpdated = (expense: Expense) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            expenses: prev.expenses.map((e) => (e.id === expense.id ? expense : e)),
          }
        : prev
    );
  };

  const handleExpenseDeleted = (id: string) => {
    setWorkspace((prev) =>
      prev ? { ...prev, expenses: prev.expenses.filter((e) => e.id !== id) } : prev
    );
  };

  const handlePlaceCreated = (place: SavedPlace) => {
    setWorkspace((prev) =>
      prev ? { ...prev, savedPlaces: [place, ...prev.savedPlaces] } : prev
    );
  };

  const handlePlaceDeleted = (id: string) => {
    setWorkspace((prev) =>
      prev ? { ...prev, savedPlaces: prev.savedPlaces.filter((p) => p.id !== id) } : prev
    );
  };

  const handleSettingsUpdated = (settings: WorkspaceSettings) => {
    setWorkspace((prev) => (prev ? { ...prev, settings } : prev));
  };

  const handleWorkspaceReset = (fresh: WorkspaceData) => {
    setWorkspace(fresh);
    setActiveTripId(fresh.trips[0]?.id || '');
  };

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.landing} element={<Landing />} />
          <Route path={ROUTES.howItWorks} element={<HowItWorks />} />
          <Route path={ROUTES.login} element={<Login />} />
        </Route>

        <Route path={ROUTES.authCallback} element={<AuthCallback />} />

        {/* Protected Workspace Routes */}
        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <WorkspaceShell
                workspace={workspace}
                loading={loading}
                loadError={loadError}
                activeTripId={activeTrip?.id || ''}
                onSelectTrip={setActiveTripId}
                alertCount={pendingWeatherAlertCount}
                activeTrip={activeTrip}
              />
            }
          >
          <Route
            path={ROUTES.dashboard}
            element={
              workspace ? (
                <Dashboard
                  trips={workspace.trips}
                  expenses={workspace.expenses}
                  activeTrip={activeTrip}
                  settings={workspace.settings}
                  onSelectTrip={setActiveTripId}
                  onNavigate={handleNavigate}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.trips}
            element={
              workspace ? (
                <MyTrips
                  trips={workspace.trips}
                  expenses={workspace.expenses}
                  settings={workspace.settings}
                  onSelectTrip={setActiveTripId}
                  onDeleteTrip={handleDeleteTrip}
                  onNavigate={handleNavigate}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.plan}
            element={
              workspace ? (
                <CreateTrip
                  settings={workspace.settings}
                  onTripCreated={handleTripCreated}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.tripDetails}
            element={
              workspace ? (
                <TripDetailsRoute
                  trips={workspace.trips}
                  settings={workspace.settings}
                  onSelectTrip={setActiveTripId}
                  onTripUpdated={handleTripUpdated}
                  onSavePlace={handleSavePlaceFromActivity}
                  onNavigate={handleNavigate}
                  onToast={addToast}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.weather}
            element={
              workspace ? (
                <WeatherIntelligence
                  trip={activeTrip}
                  settings={workspace.settings}
                  onTripUpdated={handleTripUpdated}
                  onNavigate={handleNavigate}
                  onToast={addToast}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.budget}
            element={
              workspace ? (
                <BudgetTracker
                  trip={activeTrip}
                  expenses={workspace.expenses}
                  onExpenseCreated={handleExpenseCreated}
                  onExpenseUpdated={handleExpenseUpdated}
                  onExpenseDeleted={handleExpenseDeleted}
                  onNavigate={handleNavigate}
                  onToast={addToast}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.saved}
            element={
              workspace ? (
                <SavedPlaces
                  savedPlaces={workspace.savedPlaces}
                  trips={workspace.trips}
                  defaultCurrency={workspace.settings.homeCurrency}
                  onPlaceCreated={handlePlaceCreated}
                  onPlaceDeleted={handlePlaceDeleted}
                  onTripUpdated={handleTripUpdated}
                  onToast={addToast}
                />
              ) : null
            }
          />
          <Route
            path={ROUTES.profile}
            element={
              workspace ? (
                <Settings
                  settings={workspace.settings}
                  workspaceData={workspace}
                  onSettingsUpdated={handleSettingsUpdated}
                  onWorkspaceReset={handleWorkspaceReset}
                  onToast={addToast}
                />
              ) : null
            }
          />
            <Route path="/settings" element={<Navigate to={ROUTES.profile} replace />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to={ROUTES.landing} replace />} />
      </Routes>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
