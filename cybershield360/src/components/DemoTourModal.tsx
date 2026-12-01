import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Link2,
  Presentation,
  RotateCcw,
  ScanEye,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal, NoticeBanner } from './ui/Primitives';

const TOUR_STEPS = [
  {
    title: '1. Three Original Core Engines',
    route: '/phishguard',
    icon: Link2,
    summary:
      'PhishGuard inspects URLs using deterministic lexical heuristics (HTTP vs HTTPS, punycode, IP hostnames, suspicious ports, lookalike patterns) without ever opening untrusted links.',
  },
  {
    title: '2. TruthLens Local Image Intelligence',
    route: '/truthlens',
    icon: ScanEye,
    summary:
      'TruthLens inspects JPEG, PNG, and WEBP dimensions, transparency channels, and EXIF metadata completely inside the browser—never uploading images externally or claiming fake deepfake detection.',
  },
  {
    title: '3. CyberRange & Incident Lab Training',
    route: '/cyberrange',
    icon: Swords,
    summary:
      'Interactive defensive training scenarios and incident-response playbooks with XP, badges, and Academy completion certificates.',
  },
  {
    title: '4. Security Utilities & Advisor',
    route: '/security-advisor',
    icon: Sparkles,
    summary:
      'QR Shield, Email Header Analyzer, File SHA-256 Intelligence, Zero-Storage Password Checker, HTTP Security Headers, and IP Lookup all feed unified findings into the Security Advisor and Reports Center.',
  },
];

export function DemoTourModal() {
  const {
    demoTourOpen,
    setDemoTourOpen,
    preferences,
    updatePreferences,
    loadSampleDemoData,
    removeSampleDemoData,
    reports,
  } = useApp();
  const navigate = useNavigate();
  const [stepIdx, setStepIdx] = useState(0);

  const hasSampleData = reports.some((r) => r.isSample);

  const handleClose = () => {
    if (!preferences.hasSeenWelcome) {
      updatePreferences({ hasSeenWelcome: true });
    }
    setDemoTourOpen(false);
  };

  const currentStep = TOUR_STEPS[stepIdx];
  const StepIcon = currentStep.icon;

  return (
    <Modal
      open={demoTourOpen}
      onClose={handleClose}
      title="CyberShield 360 — Competition & Guided Overview"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-blue-600 p-2 text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Unified Cybersecurity Intelligence & Awareness Platform
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Built for students, educators, and small organizations with local-first privacy,
                honest heuristics, and PDF audit reporting.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-700 dark:text-cyan-300">
            <Presentation className="h-3.5 w-3.5" />
            Presentation Mode
          </span>
        </div>

        <NoticeBanner variant="info" title="Sample Data Transparency">
          You can populate illustrative sample records to preview dashboards, reports, and
          Security Advisor recommendations immediately. Sample items are always labeled{' '}
          <strong>SAMPLE DEMO DATA</strong> and can be removed in one click without deleting your
          own scans.
        </NoticeBanner>

        {/* Guided Demonstration Path */}
        <div className="cs-card-elevated p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Compass className="h-4 w-4" />
              Guided Demonstration Path ({stepIdx + 1} / {TOUR_STEPS.length})
            </div>
            <div className="flex gap-1.5">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIdx
                      ? 'w-6 bg-blue-500'
                      : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700'
                  }`}
                  aria-label={`Go to tour step ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-blue-600 dark:border-cs-border dark:bg-cs-panel dark:text-blue-400">
              <StepIcon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-slate-900 dark:text-white">{currentStep.title}</h4>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{currentStep.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate(currentStep.route);
                  }}
                  className="cs-btn-primary py-1.5 text-xs"
                >
                  Open Module
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => (i + 1) % TOUR_STEPS.length)}
                  className="cs-btn-secondary py-1.5 text-xs"
                >
                  Next Highlight
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-cs-border">
          <div className="flex flex-wrap gap-2">
            {!hasSampleData ? (
              <button
                type="button"
                onClick={() => void loadSampleDemoData()}
                className="cs-btn-secondary text-xs"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Load Sample Demo Dataset
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void removeSampleDemoData()}
                className="cs-btn-danger text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                Reset / Remove Sample Data
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate('/about');
              }}
              className="cs-btn-secondary text-xs"
            >
              Architecture Overview
            </button>
          </div>
          <button type="button" onClick={handleClose} className="cs-btn-primary text-xs">
            Enter Platform
          </button>
        </div>
      </div>
    </Modal>
  );
}
