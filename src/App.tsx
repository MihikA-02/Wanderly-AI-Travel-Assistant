import { useEffect, useState } from 'react';
import { api } from './services/api';
import {
  Activity,
  AppPage,
  Expense,
  SavedPlace,
  Trip,
  WorkspaceData,
  WorkspaceSettings,
} from './types';
import { MainLayout } from './components/layout/MainLayout';
import { ToastContainer, ToastItem } from './components/common/ToastContainer';
import { AIAssistant } from './components/common/AIAssistant';
import { Landing } from './pages/Landing';
import { Dashboard } from './pages/Dashboard';
import { MyTrips } from './pages/MyTrips';
import { CreateTrip } from './pages/CreateTrip';
import { TripDetails } from './pages/TripDetails';
import { WeatherIntelligence } from './pages/WeatherIntelligence';
import { BudgetTracker } from './pages/BudgetTracker';
import { SavedPlaces } from './pages/SavedPlaces';
import { Settings } from './pages/Settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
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
    api
      .getWorkspace()
      .then((data) => {
        setWorkspace(data);
        if (data.trips.length > 0) {
          setActiveTripId(data.trips[0].id);
        }
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load workspace.');
      })
      .finally(() => setLoading(false));
  }, []);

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

  if (currentPage === 'landing') {
    return (
      <>
        <Landing
          onEnterWorkspace={(target) => {
            setCurrentPage(target || 'overview');
          }}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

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

  const activeTrip =
    workspace.trips.find((t) => t.id === activeTripId) || workspace.trips[0];

  const pendingWeatherAlertCount = workspace.trips.reduce(
    (sum, t) => sum + t.suggestions.filter((s) => s.status === 'pending').length,
    0
  );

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
    setCurrentPage('trip-details');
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
      <MainLayout
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        trips={workspace.trips}
        activeTripId={activeTrip?.id || ''}
        onSelectTrip={setActiveTripId}
        alertCount={pendingWeatherAlertCount}
      >
        {currentPage === 'overview' && (
          <Dashboard
            trips={workspace.trips}
            expenses={workspace.expenses}
            activeTrip={activeTrip}
            settings={workspace.settings}
            onSelectTrip={setActiveTripId}
            onNavigate={setCurrentPage}
          />
        )}

        {currentPage === 'trips' && (
          <MyTrips
            trips={workspace.trips}
            expenses={workspace.expenses}
            settings={workspace.settings}
            onSelectTrip={setActiveTripId}
            onDeleteTrip={handleDeleteTrip}
            onNavigate={setCurrentPage}
          />
        )}

        {currentPage === 'create-trip' && (
          <CreateTrip
            settings={workspace.settings}
            onTripCreated={handleTripCreated}
          />
        )}

        {currentPage === 'trip-details' && (
          <TripDetails
            trip={activeTrip}
            settings={workspace.settings}
            onTripUpdated={handleTripUpdated}
            onSavePlace={handleSavePlaceFromActivity}
            onNavigate={setCurrentPage}
            onToast={addToast}
          />
        )}

        {currentPage === 'weather' && (
          <WeatherIntelligence
            trip={activeTrip}
            settings={workspace.settings}
            onTripUpdated={handleTripUpdated}
            onNavigate={setCurrentPage}
            onToast={addToast}
          />
        )}

        {currentPage === 'budget' && (
          <BudgetTracker
            trip={activeTrip}
            expenses={workspace.expenses}
            onExpenseCreated={handleExpenseCreated}
            onExpenseUpdated={handleExpenseUpdated}
            onExpenseDeleted={handleExpenseDeleted}
            onNavigate={setCurrentPage}
            onToast={addToast}
          />
        )}

        {currentPage === 'saved' && (
          <SavedPlaces
            savedPlaces={workspace.savedPlaces}
            trips={workspace.trips}
            defaultCurrency={workspace.settings.homeCurrency}
            onPlaceCreated={handlePlaceCreated}
            onPlaceDeleted={handlePlaceDeleted}
            onTripUpdated={handleTripUpdated}
            onToast={addToast}
          />
        )}

        {currentPage === 'settings' && (
          <Settings
            settings={workspace.settings}
            workspaceData={workspace}
            onSettingsUpdated={handleSettingsUpdated}
            onWorkspaceReset={handleWorkspaceReset}
            onToast={addToast}
          />
        )}
      </MainLayout>

      <AIAssistant activeTrip={activeTrip} />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
