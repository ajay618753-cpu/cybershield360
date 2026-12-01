export type ModuleId =
  | 'phishguard'
  | 'truthlens'
  | 'cyberrange'
  | 'qr-shield'
  | 'email-security'
  | 'file-intelligence'
  | 'security-headers'
  | 'ip-lookup'
  | 'security-checkup'
  | 'incident-lab'
  | 'learning-academy';

export type RiskLevel = 'Low Risk' | 'Suspicious' | 'High Risk' | 'Informational';

export interface AnalysisIndicator {
  id: string;
  label: string;
  severity: 'info' | 'low' | 'medium' | 'high';
  description: string;
  evidence?: string;
}

export interface AnalysisReport {
  id: string;
  title: string;
  module: ModuleId;
  moduleLabel: string;
  createdAt: string;
  inputSummary: string;
  riskLevel: RiskLevel;
  riskScore?: number;
  summary: string;
  indicators: AnalysisIndicator[];
  findings: Array<{ label: string; value: string }>;
  recommendations: string[];
  limitations: string[];
  isSample?: boolean;
}

export interface ActivityRecord {
  id: string;
  module: ModuleId;
  moduleLabel: string;
  action: string;
  target: string;
  status: RiskLevel | 'Completed';
  createdAt: string;
  reportId?: string;
  details?: string;
  isSample?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface UserProfile {
  displayName: string;
  role: string;
  organization: string;
  email: string;
}

export interface AppPreferences {
  theme: 'dark' | 'light';
  notificationsEnabled: boolean;
  autoSaveReports: boolean;
  presentationMode: boolean;
  hasSeenWelcome: boolean;
}

export interface CheckupState {
  checkedIds: string[];
  lastUpdated: string | null;
}

export interface TrainingProgress {
  xp: number;
  completedScenarioIds: string[];
  scenarioScores: Record<string, number>;
  badges: string[];
  completedIncidentIds: string[];
  incidentScores: Record<string, number>;
  completedCourseIds: string[];
  quizScores: Record<string, number>;
}

export interface CyberShieldExportBundle {
  exportedAt: string;
  appVersion: string;
  profile: UserProfile;
  preferences: AppPreferences;
  checkup: CheckupState;
  training: TrainingProgress;
  reports: AnalysisReport[];
  activities: ActivityRecord[];
}
