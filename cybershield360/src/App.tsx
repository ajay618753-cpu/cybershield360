import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const PhishGuardPage = lazy(() =>
  import('./pages/PhishGuardPage').then((m) => ({ default: m.PhishGuardPage }))
);
const TruthLensPage = lazy(() =>
  import('./pages/TruthLensPage').then((m) => ({ default: m.TruthLensPage }))
);
const CyberRangePage = lazy(() =>
  import('./pages/CyberRangePage').then((m) => ({ default: m.CyberRangePage }))
);
const QrShieldPage = lazy(() =>
  import('./pages/QrShieldPage').then((m) => ({ default: m.QrShieldPage }))
);
const PasswordCheckerPage = lazy(() =>
  import('./pages/PasswordCheckerPage').then((m) => ({ default: m.PasswordCheckerPage }))
);
const EmailSecurityPage = lazy(() =>
  import('./pages/EmailSecurityPage').then((m) => ({ default: m.EmailSecurityPage }))
);
const FileIntelligencePage = lazy(() =>
  import('./pages/FileIntelligencePage').then((m) => ({ default: m.FileIntelligencePage }))
);
const SecurityHeadersPage = lazy(() =>
  import('./pages/SecurityHeadersPage').then((m) => ({ default: m.SecurityHeadersPage }))
);
const IpLookupPage = lazy(() =>
  import('./pages/IpLookupPage').then((m) => ({ default: m.IpLookupPage }))
);
const SecurityCheckupPage = lazy(() =>
  import('./pages/SecurityCheckupPage').then((m) => ({ default: m.SecurityCheckupPage }))
);
const IncidentLabPage = lazy(() =>
  import('./pages/IncidentLabPage').then((m) => ({ default: m.IncidentLabPage }))
);
const LearningAcademyPage = lazy(() =>
  import('./pages/LearningAcademyPage').then((m) => ({ default: m.LearningAcademyPage }))
);
const SecurityAdvisorPage = lazy(() =>
  import('./pages/SecurityAdvisorPage').then((m) => ({ default: m.SecurityAdvisorPage }))
);
const ThreatIntelligencePage = lazy(() =>
  import('./pages/ThreatIntelligencePage').then((m) => ({ default: m.ThreatIntelligencePage }))
);
const ReportsCenterPage = lazy(() =>
  import('./pages/ReportsCenterPage').then((m) => ({ default: m.ReportsCenterPage }))
);
const ActivityHistoryPage = lazy(() =>
  import('./pages/ActivityHistoryPage').then((m) => ({ default: m.ActivityHistoryPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-sm text-slate-500 dark:text-slate-400">
      Loading CyberShield 360 module...
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/phishguard" element={<PhishGuardPage />} />
              <Route path="/truthlens" element={<TruthLensPage />} />
              <Route path="/cyberrange" element={<CyberRangePage />} />
              <Route path="/qr-shield" element={<QrShieldPage />} />
              <Route path="/password-checker" element={<PasswordCheckerPage />} />
              <Route path="/email-security" element={<EmailSecurityPage />} />
              <Route path="/file-intelligence" element={<FileIntelligencePage />} />
              <Route path="/security-headers" element={<SecurityHeadersPage />} />
              <Route path="/ip-lookup" element={<IpLookupPage />} />
              <Route path="/security-checkup" element={<SecurityCheckupPage />} />
              <Route path="/incident-lab" element={<IncidentLabPage />} />
              <Route path="/learning-academy" element={<LearningAcademyPage />} />
              <Route path="/security-advisor" element={<SecurityAdvisorPage />} />
              <Route path="/threat-intelligence" element={<ThreatIntelligencePage />} />
              <Route path="/reports" element={<ReportsCenterPage />} />
              <Route path="/history" element={<ActivityHistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
