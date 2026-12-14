import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../utils/routes';
import {
  CurrencyCode,
  TravelStyle,
  WorkspaceData,
  WorkspaceSettings,
} from '../types';

interface SettingsProps {
  settings: WorkspaceSettings;
  workspaceData: WorkspaceData;
  onSettingsUpdated: (settings: WorkspaceSettings) => void;
  onWorkspaceReset: (fresh: WorkspaceData) => void;
  onToast: (type: 'success' | 'warning' | 'error', title: string, description?: string) => void;
}

export const Settings: React.FC<SettingsProps> = ({
  settings,
  workspaceData,
  onSettingsUpdated,
  onWorkspaceReset,
  onToast,
}) => {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.landing, { replace: true });
  };

  const updateField = async (patch: Partial<WorkspaceSettings>) => {
    try {
      const updated = await api.updateSettings(patch);
      onSettingsUpdated(updated);
      onToast('success', 'Preferences saved', 'Workspace settings updated.');
    } catch {
      onToast('error', 'Save failed', 'Could not update settings.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(workspaceData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wanderly-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('success', 'Workspace exported', 'Backup downloaded as JSON.');
  };

  const handleReset = async () => {
    try {
      const fresh = await api.resetWorkspace();
      onWorkspaceReset(fresh);
      onToast('success', 'Demo workspace restored', 'All sample trips and expenses reset.');
    } catch {
      onToast('error', 'Reset failed', 'Could not reset workspace.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your signed-in account, currency defaults, temperature units, theme, and backups.
        </p>
      </div>

      {/* Authenticated Account */}
      {profile && (
        <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="w-12 h-12 rounded-full object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-teal-500/20 border border-teal-500/30 text-teal-400 font-display font-bold text-lg flex items-center justify-center shrink-0">
                {profile.fullName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                  {profile.fullName}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/12 border border-teal-500/25 px-2 py-0.5 text-[11px] font-medium text-teal-500 dark:text-teal-300 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Google</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {profile.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 hover:border-[#F97066]/50 hover:text-[#F97066] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </section>
      )}

      {/* Regional & Display */}
      <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-6 space-y-5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Regional &amp; display
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Preferred home currency
            </span>
            <select
              value={settings.homeCurrency}
              onChange={(e) => updateField({ homeCurrency: e.target.value as CurrencyCode })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="JPY">JPY (¥)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Default budget currency
            </span>
            <select
              value={settings.defaultBudgetCurrency}
              onChange={(e) =>
                updateField({ defaultBudgetCurrency: e.target.value as CurrencyCode })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0C1320] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="JPY">JPY (¥)</option>
            </select>
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Temperature unit
            </p>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 p-1 bg-slate-50 dark:bg-[#0C1320]">
              {(['C', 'F'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => updateField({ temperatureUnit: unit })}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    settings.temperatureUnit === unit
                      ? 'bg-teal-500 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  °{unit}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">Theme</p>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 p-1 bg-slate-50 dark:bg-[#0C1320]">
              {(['dark', 'light', 'system'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateField({ theme: t })}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    settings.theme === t
                      ? 'bg-teal-500 text-slate-950'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Default Travel Preferences */}
      <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Default travel preferences
        </h2>

        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
            Default travel style
          </p>
          <div className="flex flex-wrap gap-2">
            {(['Relaxed', 'Balanced', 'Adventure'] as TravelStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() =>
                  updateField({
                    defaultPreferences: { ...settings.defaultPreferences, travelStyle: style },
                  })
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  settings.defaultPreferences.travelStyle === style
                    ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 space-y-2.5">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Notification preferences
          </p>
          {[
            { key: 'weatherAlerts' as const, label: 'Weather disruption alerts for outdoor stops' },
            { key: 'budgetThreshold' as const, label: 'Budget warning when spend exceeds 75%' },
            { key: 'itineraryReminders' as const, label: 'Daily itinerary preparation summaries' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-300">{item.label}</span>
              <input
                type="checkbox"
                checked={settings.notifications[item.key]}
                onChange={(e) =>
                  updateField({
                    notifications: {
                      ...settings.notifications,
                      [item.key]: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 accent-teal-500 rounded"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-[18px] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111927] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Data management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Local demo workspace persisted on server storage.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F97066]/40 bg-[#F97066]/10 hover:bg-[#F97066]/20 px-4 py-2 text-xs font-semibold text-[#F97066]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </section>
    </div>
  );
};
