import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Link2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { analyzeUrl, type PhishGuardResult } from '../engines/phishguard';
import { useApp } from '../context/AppContext';
import { exportReportToPdf } from '../services/pdfExport';
import {
  NoticeBanner,
  PageHeader,
  RiskBadge,
  SampleDataBadge,
} from '../components/ui/Primitives';
import type { AnalysisReport } from '../types/cybershield';

const SAMPLE_URLS = [
  { label: 'Safe Example', url: 'https://www.nist.gov/cyberframework' },
  {
    label: 'Lookalike + Port',
    url: 'http://login.micr0soft-security-verify.example.com:8080/auth?session=reset',
  },
  { label: 'Raw IP + Executable', url: 'http://198.51.100.24/update/client.exe' },
  { label: 'Punycode + @ Trick', url: 'https://paypal.com@xn--pple-43d.example.net/signin' },
];

export function PhishGuardPage() {
  const { recordAnalysis, reports, pushToast } = useApp();
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PhishGuardResult | null>(null);
  const [savedReport, setSavedReport] = useState<AnalysisReport | null>(null);

  const scanHistory = useMemo(
    () => reports.filter((r) => r.module === 'phishguard').slice(0, 8),
    [reports]
  );

  const handleAnalyze = async (e?: React.FormEvent, overrideUrl?: string) => {
    if (e) e.preventDefault();
    const target = overrideUrl ?? urlInput;
    if (overrideUrl) setUrlInput(overrideUrl);

    const outcome = analyzeUrl(target);
    if (!outcome.ok) {
      setError(outcome.error);
      setResult(null);
      setSavedReport(null);
      return;
    }

    setError(null);
    setResult(outcome.result);

    const report = await recordAnalysis({
      module: 'phishguard',
      moduleLabel: 'PhishGuard',
      action: 'Analyzed URL heuristics',
      target: outcome.result.normalizedUrl,
      riskLevel: outcome.result.riskLevel,
      riskScore: outcome.result.riskScore,
      title: `PhishGuard URL Analysis: ${outcome.result.hostname}`,
      summary: `Evaluated ${outcome.result.normalizedUrl} using deterministic lexical heuristics. Classification: ${outcome.result.riskLevel} (${outcome.result.riskScore}/100) with ${outcome.result.indicators.length} indicator(s).`,
      indicators: outcome.result.indicators,
      findings: outcome.result.findings,
      recommendations: outcome.result.recommendations,
      limitations: outcome.result.limitations,
    });
    setSavedReport(report);
    pushToast({
      title: 'PhishGuard Analysis Complete',
      description: `${outcome.result.riskLevel} (${outcome.result.riskScore}/100)`,
      variant: outcome.result.riskLevel === 'High Risk' ? 'warning' : 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="PhishGuard — URL Security Analyzer"
        subtitle="Explainable, deterministic URL inspection. Never opens or fetches untrusted links."
        badge="Core Engine #1"
      />

      <NoticeBanner variant="info" title="Heuristic Analysis vs. Verified Threat Intelligence">
        PhishGuard inspects structural and lexical patterns locally without connecting to the
        target site. A <strong>Low Risk</strong> score indicates no structural red flags were
        triggered—it never guarantees a destination is safe.
      </NoticeBanner>

      {/* Input Card */}
      <form onSubmit={(e) => void handleAnalyze(e)} className="cs-card space-y-4 p-5 sm:p-6">
        <label
          htmlFor="phishguard-url"
          className="block text-sm font-medium text-slate-900 dark:text-white"
        >
          Enter URL or domain (with or without http:// or https://)
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="phishguard-url"
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="e.g. https://portal.example.edu/login or suspicious-link.example"
            className="cs-input flex-1 font-mono text-sm"
          />
          <button type="submit" className="cs-btn-primary shrink-0">
            <Link2 className="h-4 w-4" />
            Analyze URL
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Test examples:</span>
          {SAMPLE_URLS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => void handleAnalyze(undefined, item.url)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-500/40 hover:text-blue-600 dark:border-cs-border dark:bg-cs-surface dark:text-slate-300 dark:hover:text-blue-400"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <NoticeBanner variant="error" title="Input Validation Error">
            {error}
          </NoticeBanner>
        )}
      </form>

      {/* Results */}
      {result && (
        <div className="space-y-6">
          <div className="cs-card p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-cs-border sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <RiskBadge level={result.riskLevel} />
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    Heuristic Score: {result.riskScore} / 100
                  </span>
                </div>
                <p className="mt-2 break-all font-mono text-sm font-medium text-slate-900 dark:text-white">
                  {result.normalizedUrl}
                </p>
              </div>
              {savedReport && (
                <button
                  type="button"
                  onClick={() => exportReportToPdf(savedReport)}
                  className="cs-btn-secondary shrink-0 text-xs"
                >
                  <Download className="h-4 w-4" />
                  Export PDF Report
                </button>
              )}
            </div>

            {/* Score Meter */}
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Heuristic Risk Meter</span>
                <span>{result.riskScore}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
                <div
                  className={`h-full rounded-full transition-all ${
                    result.riskLevel === 'High Risk'
                      ? 'bg-rose-500'
                      : result.riskLevel === 'Suspicious'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, result.riskScore)}%` }}
                />
              </div>
            </div>

            {/* Parsed Fields */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.findings.map((f) => (
                <div key={f.label} className="cs-card-elevated p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {f.label}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                    {f.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Detected Indicators */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="cs-card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-blue-500" />
                Detected Indicators ({result.indicators.length})
              </h3>
              {result.indicators.length === 0 ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    No lexical phishing indicators were triggered by deterministic checks. Verify
                    sender authenticity before trusting any link.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {result.indicators.map((ind) => (
                    <div
                      key={ind.id}
                      className="rounded-lg border border-slate-200 p-3.5 dark:border-cs-border"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {ind.label}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            ind.severity === 'high'
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : ind.severity === 'medium'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {ind.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {ind.description}
                      </p>
                      {ind.evidence && (
                        <p className="mt-1.5 break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Evidence: {ind.evidence}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-5">
              <div className="cs-card p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Recommended User Actions
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {result.recommendations.map((rec) => (
                    <li key={rec} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="cs-card p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Info className="h-4 w-4 text-amber-500" />
                  Analysis Limitations
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {result.limitations.map((lim) => (
                    <li key={lim} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scan History */}
      <div className="cs-card p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Recent PhishGuard Scan History
        </h3>
        {scanHistory.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No URL analyses recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {scanHistory.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 dark:border-cs-border sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-mono text-xs font-medium text-slate-900 dark:text-white">
                      {item.inputSummary}
                    </span>
                    {item.isSample && <SampleDataBadge />}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <RiskBadge level={item.riskLevel} />
                  <button
                    type="button"
                    onClick={() => exportReportToPdf(item)}
                    className="cs-btn-secondary px-2.5 py-1 text-xs"
                  >
                    PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
