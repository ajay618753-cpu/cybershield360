import { useState } from 'react';
import { Check, Copy, Download, FileSearch, Upload } from 'lucide-react';
import { analyzeFileLocally, type FileIntelligenceResult } from '../engines/fileIntelligence';
import { useApp } from '../context/AppContext';
import { exportReportToPdf } from '../services/pdfExport';
import { NoticeBanner, PageHeader, RiskBadge } from '../components/ui/Primitives';
import type { AnalysisReport } from '../types/cybershield';

export function FileIntelligencePage() {
  const { recordAnalysis, pushToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<FileIntelligenceResult | null>(null);
  const [savedReport, setSavedReport] = useState<AnalysisReport | null>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    setCopied(false);
    try {
      const inspected = await analyzeFileLocally(file);
      setResult(inspected);

      const report = await recordAnalysis({
        module: 'file-intelligence',
        moduleLabel: 'File Intelligence',
        action: 'Generated SHA-256 & metadata',
        target: `${inspected.fileName} (${inspected.sha256.slice(0, 16)}...)`,
        riskLevel: inspected.riskLevel,
        title: `File Intelligence Report: ${inspected.fileName}`,
        summary: `Computed browser-native SHA-256 hash (${inspected.sha256}) and verified magic header (${inspected.magicSignature}) locally without executing or uploading the file.`,
        indicators: inspected.indicators,
        findings: inspected.findings,
        recommendations: inspected.recommendations,
        limitations: inspected.limitations,
      });
      setSavedReport(report);
      pushToast({
        title: 'SHA-256 Fingerprint Generated',
        description: inspected.fileName,
        variant: 'success',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyHash = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.sha256);
    setCopied(true);
    pushToast({ title: 'SHA-256 Copied to Clipboard', variant: 'info' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="File Intelligence"
        subtitle="Browser-native SHA-256 cryptographic hashing, file signature inspection, and filename safety checks."
        badge="Web Crypto API"
      />

      <NoticeBanner variant="warning" title="Important Scope Notice">
        Files are processed completely inside your browser and are <strong>never</strong> executed
        or uploaded. Generating a SHA-256 hash identifies a file uniquely for integrity checks—it
        does <strong>not</strong> constitute antivirus or malware detection.
      </NoticeBanner>

      <label className="cs-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-slate-300 p-8 text-center transition hover:border-blue-500/50 dark:border-cs-border">
        <input
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />
        <Upload className="mb-3 h-8 w-8 text-blue-500" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Select any file to inspect locally
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Computes SHA-256 digest and inspects binary header without executing file contents
        </p>
      </label>

      {loading && (
        <div className="cs-card flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
          <FileSearch className="h-5 w-5 animate-pulse text-blue-500" />
          Hashing file locally via Web Crypto API...
        </div>
      )}

      {result && !loading && (
        <div className="cs-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-cs-border">
            <div className="flex items-center gap-3">
              <RiskBadge level={result.riskLevel} />
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {result.fileName}
              </span>
            </div>
            {savedReport && (
              <button
                type="button"
                onClick={() => exportReportToPdf(savedReport)}
                className="cs-btn-primary text-xs"
              >
                <Download className="h-4 w-4" />
                Download PDF Report
              </button>
            )}
          </div>

          <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                SHA-256 Cryptographic Hash
              </span>
              <button
                type="button"
                onClick={() => void handleCopyHash()}
                className="cs-btn-secondary px-2.5 py-1 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Hash'}
              </button>
            </div>
            <p className="mt-2 break-all font-mono text-xs font-medium text-slate-900 dark:text-cyan-300">
              {result.sha256}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.findings.slice(0, 5).map((f) => (
              <div key={f.label} className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">{f.label}</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-900 dark:text-white">
                  {f.value}
                </p>
              </div>
            ))}
            <div className="cs-card-elevated p-3">
              <p className="text-[11px] uppercase text-slate-500">File Modified</p>
              <p className="mt-1 font-mono text-xs text-slate-900 dark:text-white">
                {new Date(result.lastModified).toLocaleString()}
              </p>
            </div>
          </div>

          {result.indicators.length > 0 && (
            <div className="space-y-2">
              {result.indicators.map((ind) => (
                <NoticeBanner key={ind.id} variant="warning" title={ind.label}>
                  {ind.description}
                </NoticeBanner>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
