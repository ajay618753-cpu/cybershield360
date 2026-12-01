import { useMemo, useState } from 'react';
import { Download, Eye, FileText, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportReportToPdf } from '../services/pdfExport';
import { clearAllReports, exportAllDataBundle } from '../services/storage';
import {
  EmptyState,
  Modal,
  PageHeader,
  RiskBadge,
  SampleDataBadge,
} from '../components/ui/Primitives';
import type { AnalysisReport } from '../types/cybershield';

export function ReportsCenterPage() {
  const { reports, deleteReport, pushToast, resetAllWorkspace } = useApp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const modules = useMemo(
    () => ['All', ...Array.from(new Set(reports.map((r) => r.moduleLabel)))],
    [reports]
  );

  const filtered = useMemo(() => {
    const terms = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return reports.filter((r) => {
      const haystack = `${r.title} ${r.inputSummary} ${r.summary} ${r.moduleLabel} ${r.riskLevel}`.toLocaleLowerCase();
      const matchesQuery = terms.length === 0 || terms.every((t) => haystack.includes(t));
      const matchesModule = moduleFilter === 'All' || r.moduleLabel === moduleFilter;
      const matchesDate = !dateFilter || r.createdAt.startsWith(dateFilter);
      return matchesQuery && matchesModule && matchesDate;
    });
  }, [dateFilter, moduleFilter, reports, search]);

  const handleExportAllJson = async () => {
    const bundle = await exportAllDataBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield360-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Workspace Data Exported (JSON)', variant: 'success' });
  };

  const handleExportSingleJson = (report: AnalysisReport) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield360-report-${report.id.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports Center"
        subtitle="Inspect, filter, and export professional PDF or JSON security analysis reports stored locally in IndexedDB."
        badge={`${reports.length} Report(s)`}
        actions={
          <>
            <button
              type="button"
              onClick={() => void handleExportAllJson()}
              className="cs-btn-secondary text-xs"
            >
              <Download className="h-4 w-4" />
              Export Local Data
            </button>
            {reports.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="cs-btn-danger text-xs"
              >
                <Trash2 className="h-4 w-4" />
                Clear Reports
              </button>
            )}
          </>
        }
      />

      {/* Filters */}
      <div className="cs-card grid gap-3 p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, target, or findings..."
            className="cs-input pl-9"
            aria-label="Search reports"
          />
        </div>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="cs-input"
          aria-label="Filter reports by module"
        >
          {modules.map((m) => (
            <option key={m} value={m}>
              {m === 'All' ? 'All Modules' : m}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="cs-input"
          aria-label="Filter reports by date"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No matching analysis reports"
          description="Run any analyzer such as PhishGuard, TruthLens, Email Security, or File Intelligence to generate structured audit reports."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((report) => (
            <div
              key={report.id}
              className="cs-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {report.moduleLabel}
                  </span>
                  <RiskBadge level={report.riskLevel} />
                  {report.isSample && <SampleDataBadge />}
                  <span className="text-xs text-slate-400">
                    {new Date(report.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {report.title}
                </h3>
                <p className="truncate font-mono text-xs text-slate-600 dark:text-slate-400">
                  {report.inputSummary}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(report)}
                  className="cs-btn-secondary px-3 py-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View
                </button>
                <button
                  type="button"
                  onClick={() => exportReportToPdf(report)}
                  className="cs-btn-primary px-3 py-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => void deleteReport(report.id)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-500/40 hover:text-rose-500 dark:border-cs-border"
                  aria-label="Delete report"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport?.title || 'Report Details'}
        maxWidth="max-w-3xl"
      >
        {selectedReport && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <RiskBadge level={selectedReport.riskLevel} />
                {selectedReport.isSample && <SampleDataBadge />}
                <span className="text-slate-500">
                  {selectedReport.moduleLabel} •{' '}
                  {new Date(selectedReport.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportSingleJson(selectedReport)}
                  className="cs-btn-secondary px-3 py-1.5 text-xs"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => exportReportToPdf(selectedReport)}
                  className="cs-btn-primary px-3 py-1.5 text-xs"
                >
                  Download PDF
                </button>
              </div>
            </div>

            <div className="cs-card-elevated p-3.5">
              <p className="font-semibold text-slate-500 uppercase">Target / Input</p>
              <p className="mt-1 break-all font-mono text-slate-900 dark:text-white">
                {selectedReport.inputSummary}
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 dark:text-white">Executive Summary</h4>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedReport.summary}
              </p>
            </div>

            {selectedReport.findings.length > 0 && (
              <div>
                <h4 className="mb-2 font-semibold text-slate-900 dark:text-white">
                  Technical Findings
                </h4>
                <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-cs-border dark:border-cs-border">
                  {selectedReport.findings.map((f) => (
                    <div key={f.label} className="flex justify-between gap-4 px-3 py-2">
                      <span className="font-medium text-slate-500">{f.label}</span>
                      <span className="break-all text-right font-mono text-slate-900 dark:text-white">
                        {f.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedReport.recommendations.length > 0 && (
              <div>
                <h4 className="mb-1.5 font-semibold text-slate-900 dark:text-white">
                  Recommendations
                </h4>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  {selectedReport.recommendations.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {selectedReport.limitations.length > 0 && (
              <div>
                <h4 className="mb-1.5 font-semibold text-slate-900 dark:text-white">Limitations</h4>
                <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                  {selectedReport.limitations.map((l) => (
                    <li key={l}>- {l}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear All Stored Reports?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <p className="text-slate-600 dark:text-slate-300">
            This will permanently delete all locally stored reports from IndexedDB on this browser.
            Consider exporting a JSON backup first.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="cs-btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await clearAllReports();
                await resetAllWorkspace();
                setConfirmClear(false);
              }}
              className="cs-btn-danger text-xs"
            >
              Confirm Clear All
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
