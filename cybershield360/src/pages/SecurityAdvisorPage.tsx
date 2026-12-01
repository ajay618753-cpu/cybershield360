import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SECURITY_CHECKUP_ITEMS } from '../data/securityCheckupData';
import { CYBERRANGE_SCENARIOS } from '../data/cyberRangeData';
import {
  EmptyState,
  NoticeBanner,
  PageHeader,
  RiskBadge,
  SampleDataBadge,
} from '../components/ui/Primitives';

interface AdvisorGuidance {
  id: string;
  title: string;
  sourceModule: string;
  severity: 'High' | 'Medium' | 'Info';
  explanation: string;
  actions: string[];
  learningLinkLabel: string;
  learningRoute: string;
  isSample?: boolean;
}

export function SecurityAdvisorPage() {
  const { reports, checkup, training } = useApp();
  const navigate = useNavigate();

  const guidanceItems = useMemo(() => {
    const items: AdvisorGuidance[] = [];

    const phishHigh = reports.filter(
      (r) => r.module === 'phishguard' && (r.riskLevel === 'High Risk' || r.riskLevel === 'Suspicious')
    );
    if (phishHigh.length > 0) {
      items.push({
        id: 'adv-phish',
        title: `${phishHigh.length} Flagged URL(s) in PhishGuard`,
        sourceModule: 'PhishGuard',
        severity: phishHigh.some((r) => r.riskLevel === 'High Risk') ? 'High' : 'Medium',
        explanation:
          'Deterministic URL inspections identified structural phishing indicators such as lookalike hostnames, non-standard ports, HTTP-only links, or credential-themed query paths.',
        actions: [
          'Do not open flagged URLs or submit credentials.',
          'Verify official domains through saved bookmarks.',
        ],
        learningLinkLabel: 'Study Phishing & Social Engineering',
        learningRoute: '/learning-academy',
        isSample: phishHigh.every((r) => r.isSample),
      });
    }

    const qrFlagged = reports.filter(
      (r) => r.module === 'qr-shield' && (r.riskLevel === 'High Risk' || r.riskLevel === 'Suspicious')
    );
    if (qrFlagged.length > 0) {
      items.push({
        id: 'adv-qr',
        title: `${qrFlagged.length} Suspicious QR Code URL(s) Decoded`,
        sourceModule: 'QR Shield',
        severity: 'Medium',
        explanation: 'Decoded QR payloads contained links triggering PhishGuard risk indicators.',
        actions: ['Avoid scanning untrusted physical or emailed QR codes into mobile browsers directly.'],
        learningLinkLabel: 'Practice Phishing Defense in CyberRange',
        learningRoute: '/cyberrange',
        isSample: qrFlagged.every((r) => r.isSample),
      });
    }

    const emailFlagged = reports.filter(
      (r) => r.module === 'email-security' && (r.riskLevel === 'High Risk' || r.riskLevel === 'Suspicious')
    );
    if (emailFlagged.length > 0) {
      items.push({
        id: 'adv-email',
        title: `${emailFlagged.length} Email Header Anomalie(s) Detected`,
        sourceModule: 'Email Security',
        severity: 'High',
        explanation:
          'Header analysis recorded Reply-To domain mismatches or SPF/DKIM/DMARC authentication failures.',
        actions: [
          'Confirm urgent financial or credential requests via an independent phone call or official directory.',
        ],
        learningLinkLabel: 'Run Suspicious Email Incident Drill',
        learningRoute: '/incident-lab',
        isSample: emailFlagged.every((r) => r.isSample),
      });
    }

    const truthReports = reports.filter((r) => r.module === 'truthlens');
    if (truthReports.length > 0) {
      items.push({
        id: 'adv-truthlens',
        title: `${truthReports.length} TruthLens Image Inspection(s) Recorded`,
        sourceModule: 'TruthLens',
        severity: 'Info',
        explanation:
          'Remember that missing EXIF metadata is common after social media compression and does not prove tampering; conversely, embedded GPS tags can leak location privacy.',
        actions: [
          'Cross-check disputed media with reverse image search and reputable primary sources.',
        ],
        learningLinkLabel: 'Review Digital Privacy Module',
        learningRoute: '/learning-academy',
        isSample: truthReports.every((r) => r.isSample),
      });
    }

    const fileFlagged = reports.filter(
      (r) => r.module === 'file-intelligence' && r.riskLevel !== 'Informational'
    );
    if (fileFlagged.length > 0) {
      items.push({
        id: 'adv-file',
        title: `${fileFlagged.length} Executable or Double-Extension File(s) Inspected`,
        sourceModule: 'File Intelligence',
        severity: 'Medium',
        explanation:
          'Uploaded file properties matched executable signatures or risky extensions. Hashing alone does not scan for malware.',
        actions: ['Scan untrusted executables with updated endpoint antivirus before running.'],
        learningLinkLabel: 'Study Malware Awareness',
        learningRoute: '/learning-academy',
      });
    }

    const uncheckedEssentials = SECURITY_CHECKUP_ITEMS.filter(
      (i) => i.priority === 'Essential' && !checkup.checkedIds.includes(i.id)
    );
    if (checkup.checkedIds.length > 0 && uncheckedEssentials.length > 0) {
      items.push({
        id: 'adv-checkup',
        title: `${uncheckedEssentials.length} Essential Security Checkup Item(s) Pending`,
        sourceModule: 'Security Checkup',
        severity: 'Medium',
        explanation: `Your self-assessment shows pending essential controls such as "${uncheckedEssentials[0].title}".`,
        actions: uncheckedEssentials.slice(0, 3).map((u) => u.title),
        learningLinkLabel: 'Resume Security Checkup',
        learningRoute: '/security-checkup',
      });
    }

    if (training.completedScenarioIds.length > 0 && training.completedScenarioIds.length < CYBERRANGE_SCENARIOS.length) {
      items.push({
        id: 'adv-cyberrange',
        title: 'Continue CyberRange Training Path',
        sourceModule: 'CyberRange',
        severity: 'Info',
        explanation: `You have completed ${training.completedScenarioIds.length} of ${CYBERRANGE_SCENARIOS.length} defensive scenarios.`,
        actions: ['Try Intermediate and Advanced modules to build incident readiness.'],
        learningLinkLabel: 'Open CyberRange',
        learningRoute: '/cyberrange',
      });
    }

    return items;
  }, [checkup.checkedIds, reports, training.completedScenarioIds.length]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Advisor"
        subtitle="Unified deterministic recommendations derived strictly from your recorded CyberShield 360 inspections and assessments."
        badge="Deterministic Engine"
      />

      <NoticeBanner variant="info" title="Evidence-Only Guidance">
        Security Advisor never invents threats or claims detections outside modules you have
        actually run. Every recommendation below traces directly to stored workspace findings.
      </NoticeBanner>

      {guidanceItems.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No findings available to synthesize yet"
          description="Run PhishGuard, TruthLens, QR Shield, Email Security, File Intelligence, Security Checkup, or CyberRange to generate personalized deterministic guidance."
          action={
            <button
              type="button"
              onClick={() => navigate('/phishguard')}
              className="cs-btn-primary text-xs"
            >
              Start With PhishGuard
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {guidanceItems.map((item) => (
            <div key={item.id} className="cs-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldAlert
                    className={`h-4 w-4 ${
                      item.severity === 'High'
                        ? 'text-rose-500'
                        : item.severity === 'Medium'
                          ? 'text-amber-500'
                          : 'text-cyan-500'
                    }`}
                  />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  {item.isSample && <SampleDataBadge />}
                </div>
                <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-cs-border dark:text-slate-300">
                  Source: {item.sourceModule}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{item.explanation}</p>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                {item.actions.map((act) => (
                  <li key={act} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate(item.learningRoute)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {item.learningLinkLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Finding History Snapshot */}
      {reports.length > 0 && (
        <div className="cs-card p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Source Findings Feed ({reports.length})
          </h3>
          <div className="space-y-2">
            {reports.slice(0, 6).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-cs-border"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {r.moduleLabel}
                  </span>
                  {r.isSample && <SampleDataBadge />}
                  <span className="text-slate-500">{r.inputSummary}</span>
                </div>
                <RiskBadge level={r.riskLevel} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
