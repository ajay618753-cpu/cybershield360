import React, { useState } from 'react';
import { Download, Moon, Presentation, Save, Shield, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportAllDataBundle } from '../services/storage';
import { Modal, NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function SettingsPage() {
  const {
    profile,
    updateProfile,
    preferences,
    updatePreferences,
    resetAllWorkspace,
    loadSampleDemoData,
    removeSampleDemoData,
    reports,
    pushToast,
  } = useApp();

  const [formProfile, setFormProfile] = useState(profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const hasSampleData = reports.some((r) => r.isSample);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(formProfile);
    pushToast({ title: 'Profile Saved Locally', variant: 'success' });
  };

  const handleExportAll = async () => {
    const bundle = await exportAllDataBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield360-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Full Local Workspace Exported', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Workspace Preferences"
        subtitle="Manage local profile identity, theme appearance, notifications, presentation demo data, and browser storage."
        badge="v1.0.0"
      />

      <NoticeBanner variant="info" title="Local-Only Persistence Disclosure">
        All profile settings, analysis reports, checkup states, and training progress are stored
        strictly in this browser (localStorage & IndexedDB). CyberShield 360 does not sync local
        workspace data across external devices or cloud accounts.
      </NoticeBanner>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <form onSubmit={handleSaveProfile} className="cs-card space-y-4 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            User Profile (Used on Certificates & Reports)
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Display Name
            </label>
            <input
              type="text"
              value={formProfile.displayName}
              onChange={(e) => setFormProfile({ ...formProfile, displayName: e.target.value })}
              className="cs-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Role / Title
            </label>
            <input
              type="text"
              value={formProfile.role}
              onChange={(e) => setFormProfile({ ...formProfile, role: e.target.value })}
              className="cs-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Institution / Organization
            </label>
            <input
              type="text"
              value={formProfile.organization}
              onChange={(e) => setFormProfile({ ...formProfile, organization: e.target.value })}
              className="cs-input"
            />
          </div>
          <button type="submit" className="cs-btn-primary text-xs">
            <Save className="h-4 w-4" />
            Save Profile
          </button>
        </form>

        {/* Preferences */}
        <div className="space-y-6">
          <div className="cs-card space-y-4 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Appearance & Notifications
            </h2>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 dark:border-cs-border">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Color Theme</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between Enterprise Navy Dark and Clean Light mode
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })
                }
                className="cs-btn-secondary text-xs"
              >
                {preferences.theme === 'dark' ? (
                  <>
                    <Moon className="h-4 w-4" /> Dark Mode
                  </>
                ) : (
                  <>
                    <Sun className="h-4 w-4" /> Light Mode
                  </>
                )}
              </button>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-3.5 dark:border-cs-border">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Alert Notifications
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Record alerts in the top notification panel for Suspicious or High-Risk findings
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.notificationsEnabled}
                onChange={(e) => updatePreferences({ notificationsEnabled: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-3.5 dark:border-cs-border">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Auto-Save Reports to Reports Center
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Automatically store analysis results in IndexedDB
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoSaveReports}
                onChange={(e) => updatePreferences({ autoSaveReports: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          </div>

          <div className="cs-card space-y-4 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Data Management & Presentation Mode
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleExportAll()}
                className="cs-btn-secondary text-xs"
              >
                <Download className="h-4 w-4" />
                Export All Local Data (JSON)
              </button>

              {!hasSampleData ? (
                <button
                  type="button"
                  onClick={() => void loadSampleDemoData()}
                  className="cs-btn-secondary text-xs"
                >
                  <Presentation className="h-4 w-4 text-cyan-500" />
                  Load Sample Demo Data
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void removeSampleDemoData()}
                  className="cs-btn-secondary text-xs"
                >
                  Remove Sample Demo Data
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="cs-btn-danger text-xs"
              >
                <Trash2 className="h-4 w-4" />
                Clear All Stored Data
              </button>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Shield className="h-3.5 w-3.5 text-blue-500" />
              CyberShield 360 Platform Version 1.0.0
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset Entire Local Workspace?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <p className="text-slate-600 dark:text-slate-300">
            This clears all localStorage preferences, XP/checkup progress, and all IndexedDB reports
            and activity logs.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="cs-btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await resetAllWorkspace();
                setConfirmReset(false);
              }}
              className="cs-btn-danger text-xs"
            >
              Reset Everything
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
