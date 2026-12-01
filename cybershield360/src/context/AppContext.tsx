import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearAllWorkspaceData,
  DEFAULT_CHECKUP,
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  DEFAULT_TRAINING,
  deleteActivityById,
  deleteReportById,
  getAllActivities,
  getAllReports,
  loadCheckup,
  loadNotifications,
  loadPreferences,
  loadProfile,
  loadTraining,
  putActivity,
  putReport,
  saveCheckup,
  saveNotifications,
  savePreferences,
  saveProfile,
  saveTraining,
} from '../services/storage';
import { SAMPLE_DEMO_ACTIVITIES, SAMPLE_DEMO_REPORTS } from '../data/demoData';
import type {
  ActivityRecord,
  AnalysisReport,
  AppPreferences,
  CheckupState,
  ModuleId,
  NotificationItem,
  RiskLevel,
  TrainingProgress,
  UserProfile,
} from '../types/cybershield';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextValue {
  isHydrated: boolean;
  profile: UserProfile;
  preferences: AppPreferences;
  checkup: CheckupState;
  training: TrainingProgress;
  reports: AnalysisReport[];
  activities: ActivityRecord[];
  notifications: NotificationItem[];
  toasts: ToastMessage[];
  demoTourOpen: boolean;
  setDemoTourOpen: (open: boolean) => void;
  updateProfile: (next: Partial<UserProfile>) => void;
  updatePreferences: (next: Partial<AppPreferences>) => void;
  toggleCheckupItem: (id: string) => void;
  completeCyberRangeScenario: (scenarioId: string, score: number, xpEarned: number, badge?: string) => void;
  completeIncidentLab: (incidentId: string, score: number, xpEarned: number, badge?: string) => void;
  completeAcademyCourse: (courseId: string, scorePercent: number, xpEarned: number) => void;
  recordAnalysis: (params: {
    module: ModuleId;
    moduleLabel: string;
    action: string;
    target: string;
    riskLevel: RiskLevel;
    riskScore?: number;
    title: string;
    summary: string;
    indicators: AnalysisReport['indicators'];
    findings: AnalysisReport['findings'];
    recommendations: string[];
    limitations: string[];
    saveReport?: boolean;
  }) => Promise<AnalysisReport>;
  deleteReport: (id: string) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;
  loadSampleDemoData: () => Promise<void>;
  removeSampleDemoData: () => Promise<void>;
  resetAllWorkspace: () => Promise<void>;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [checkup, setCheckup] = useState<CheckupState>(() => loadCheckup());
  const [training, setTraining] = useState<TrainingProgress>(() => loadTraining());
  const [reports, setReports] = useState<AnalysisReport[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadNotifications());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [demoTourOpen, setDemoTourOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.theme === 'dark');
  }, [preferences.theme]);

  useEffect(() => {
    let active = true;
    Promise.all([getAllReports(), getAllActivities()])
      .then(([loadedReports, loadedActivities]) => {
        if (!active) return;
        setReports(loadedReports);
        setActivities(loadedActivities);
      })
      .finally(() => {
        if (active) setIsHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const addNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => {
      if (!preferences.notificationsEnabled) return;
      const nextItem: NotificationItem = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        const updated = [nextItem, ...prev].slice(0, 30);
        saveNotifications(updated);
        return updated;
      });
    },
    [preferences.notificationsEnabled]
  );

  const updateProfile = useCallback((next: Partial<UserProfile>) => {
    setProfile((prev) => {
      const merged = { ...prev, ...next };
      saveProfile(merged);
      return merged;
    });
  }, []);

  const updatePreferences = useCallback((next: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const merged = { ...prev, ...next };
      savePreferences(merged);
      return merged;
    });
  }, []);

  const toggleCheckupItem = useCallback((id: string) => {
    setCheckup((prev) => {
      const exists = prev.checkedIds.includes(id);
      const checkedIds = exists
        ? prev.checkedIds.filter((x) => x !== id)
        : [...prev.checkedIds, id];
      const next: CheckupState = {
        checkedIds,
        lastUpdated: new Date().toISOString(),
      };
      saveCheckup(next);
      return next;
    });
  }, []);

  const completeCyberRangeScenario = useCallback(
    (scenarioId: string, score: number, xpEarned: number, badge?: string) => {
      setTraining((prev) => {
        const alreadyDone = prev.completedScenarioIds.includes(scenarioId);
        const completedScenarioIds = alreadyDone
          ? prev.completedScenarioIds
          : [...prev.completedScenarioIds, scenarioId];
        const prevScore = prev.scenarioScores[scenarioId] ?? 0;
        const nextBadges =
          badge && !prev.badges.includes(badge) ? [...prev.badges, badge] : prev.badges;
        const next: TrainingProgress = {
          ...prev,
          xp: prev.xp + (alreadyDone ? 0 : xpEarned),
          completedScenarioIds,
          scenarioScores: {
            ...prev.scenarioScores,
            [scenarioId]: Math.max(prevScore, score),
          },
          badges: nextBadges,
        };
        saveTraining(next);
        return next;
      });

      const act: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        module: 'cyberrange',
        moduleLabel: 'CyberRange',
        action: 'Completed training scenario',
        target: scenarioId,
        status: 'Completed',
        createdAt: new Date().toISOString(),
        details: `Score: ${score}%`,
      };
      void putActivity(act);
      setActivities((prev) => [act, ...prev]);
    },
    []
  );

  const completeIncidentLab = useCallback(
    (incidentId: string, score: number, xpEarned: number, badge?: string) => {
      setTraining((prev) => {
        const alreadyDone = prev.completedIncidentIds.includes(incidentId);
        const completedIncidentIds = alreadyDone
          ? prev.completedIncidentIds
          : [...prev.completedIncidentIds, incidentId];
        const prevScore = prev.incidentScores[incidentId] ?? 0;
        const nextBadges =
          badge && !prev.badges.includes(badge) ? [...prev.badges, badge] : prev.badges;
        const next: TrainingProgress = {
          ...prev,
          xp: prev.xp + (alreadyDone ? 0 : xpEarned),
          completedIncidentIds,
          incidentScores: {
            ...prev.incidentScores,
            [incidentId]: Math.max(prevScore, score),
          },
          badges: nextBadges,
        };
        saveTraining(next);
        return next;
      });

      const act: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        module: 'incident-lab',
        moduleLabel: 'Incident Lab',
        action: 'Completed incident response drill',
        target: incidentId,
        status: 'Completed',
        createdAt: new Date().toISOString(),
        details: `Score: ${score}%`,
      };
      void putActivity(act);
      setActivities((prev) => [act, ...prev]);
    },
    []
  );

  const completeAcademyCourse = useCallback(
    (courseId: string, scorePercent: number, xpEarned: number) => {
      setTraining((prev) => {
        const alreadyDone = prev.completedCourseIds.includes(courseId);
        const completedCourseIds = alreadyDone
          ? prev.completedCourseIds
          : [...prev.completedCourseIds, courseId];
        const prevScore = prev.quizScores[courseId] ?? 0;
        const next: TrainingProgress = {
          ...prev,
          xp: prev.xp + (alreadyDone ? 0 : xpEarned),
          completedCourseIds,
          quizScores: {
            ...prev.quizScores,
            [courseId]: Math.max(prevScore, scorePercent),
          },
          badges:
            completedCourseIds.length >= 3 && !prev.badges.includes('Academy Scholar')
              ? [...prev.badges, 'Academy Scholar']
              : prev.badges,
        };
        saveTraining(next);
        return next;
      });

      const act: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        module: 'learning-academy',
        moduleLabel: 'Learning Academy',
        action: 'Completed course assessment',
        target: courseId,
        status: 'Completed',
        createdAt: new Date().toISOString(),
        details: `Quiz score: ${scorePercent}%`,
      };
      void putActivity(act);
      setActivities((prev) => [act, ...prev]);
    },
    []
  );

  const recordAnalysis = useCallback(
    async (params: {
      module: ModuleId;
      moduleLabel: string;
      action: string;
      target: string;
      riskLevel: RiskLevel;
      riskScore?: number;
      title: string;
      summary: string;
      indicators: AnalysisReport['indicators'];
      findings: AnalysisReport['findings'];
      recommendations: string[];
      limitations: string[];
      saveReport?: boolean;
    }): Promise<AnalysisReport> => {
      const now = new Date().toISOString();
      const reportId = `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const report: AnalysisReport = {
        id: reportId,
        title: params.title,
        module: params.module,
        moduleLabel: params.moduleLabel,
        createdAt: now,
        inputSummary: params.target,
        riskLevel: params.riskLevel,
        riskScore: params.riskScore,
        summary: params.summary,
        indicators: params.indicators,
        findings: params.findings,
        recommendations: params.recommendations,
        limitations: params.limitations,
      };

      const shouldSave = params.saveReport ?? preferences.autoSaveReports;
      if (shouldSave) {
        await putReport(report);
        setReports((prev) => [report, ...prev]);
      }

      const activity: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        module: params.module,
        moduleLabel: params.moduleLabel,
        action: params.action,
        target: params.target,
        status: params.riskLevel,
        createdAt: now,
        reportId: shouldSave ? reportId : undefined,
      };
      await putActivity(activity);
      setActivities((prev) => [activity, ...prev]);

      if (params.riskLevel === 'High Risk' || params.riskLevel === 'Suspicious') {
        addNotification({
          title: `${params.moduleLabel}: ${params.riskLevel}`,
          message: `${params.action} (${params.target.slice(0, 64)})`,
          type: 'warning',
          link: '/reports',
        });
      }

      return report;
    },
    [addNotification, preferences.autoSaveReports]
  );

  const deleteReport = useCallback(async (id: string) => {
    await deleteReportById(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const deleteActivity = useCallback(async (id: string) => {
    await deleteActivityById(id);
    setActivities((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const loadSampleDemoData = useCallback(async () => {
    for (const r of SAMPLE_DEMO_REPORTS) {
      await putReport(r);
    }
    for (const a of SAMPLE_DEMO_ACTIVITIES) {
      await putActivity(a);
    }
    const [allR, allA] = await Promise.all([getAllReports(), getAllActivities()]);
    setReports(allR);
    setActivities(allA);
    updatePreferences({ presentationMode: true });
    pushToast({
      title: 'Sample Demo Data Loaded',
      description: 'Illustrative records added with clear SAMPLE DEMO DATA badges.',
      variant: 'info',
    });
  }, [pushToast, updatePreferences]);

  const removeSampleDemoData = useCallback(async () => {
    const sampleReportIds = reports.filter((r) => r.isSample).map((r) => r.id);
    const sampleActIds = activities.filter((a) => a.isSample).map((a) => a.id);
    await Promise.all([
      ...sampleReportIds.map((id) => deleteReportById(id)),
      ...sampleActIds.map((id) => deleteActivityById(id)),
    ]);
    setReports((prev) => prev.filter((r) => !r.isSample));
    setActivities((prev) => prev.filter((a) => !a.isSample));
    updatePreferences({ presentationMode: false });
    pushToast({
      title: 'Sample Demo Data Removed',
      description: 'Your own analysis records remain untouched.',
      variant: 'success',
    });
  }, [activities, pushToast, reports, updatePreferences]);

  const resetAllWorkspace = useCallback(async () => {
    await clearAllWorkspaceData();
    setProfile(DEFAULT_PROFILE);
    setPreferences({ ...DEFAULT_PREFERENCES, hasSeenWelcome: true });
    setCheckup(DEFAULT_CHECKUP);
    setTraining(DEFAULT_TRAINING);
    setReports([]);
    setActivities([]);
    setNotifications([]);
    pushToast({
      title: 'Workspace Reset Complete',
      description: 'All local storage and IndexedDB records were cleared.',
      variant: 'info',
    });
  }, [pushToast]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(updated);
      return updated;
    });
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    saveNotifications([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        profile,
        preferences,
        checkup,
        training,
        reports,
        activities,
        notifications,
        toasts,
        demoTourOpen,
        setDemoTourOpen,
        updateProfile,
        updatePreferences,
        toggleCheckupItem,
        completeCyberRangeScenario,
        completeIncidentLab,
        completeAcademyCourse,
        recordAnalysis,
        deleteReport,
        deleteActivity,
        loadSampleDemoData,
        removeSampleDemoData,
        resetAllWorkspace,
        markAllNotificationsRead,
        clearNotifications,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
