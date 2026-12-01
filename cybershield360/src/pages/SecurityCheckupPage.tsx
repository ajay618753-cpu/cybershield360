import { useMemo } from 'react';
import { CheckSquare, Save, ShieldCheck, Square } from 'lucide-react';
import { SECURITY_CHECKUP_ITEMS } from '../data/securityCheckupData';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function SecurityCheckupPage() {
  const { checkup, toggleCheckupItem, recordAnalysis, pushToast } = useApp();

  const total = SECURITY_CHECKUP_ITEMS.length;
  const completedCount = checkup.checkedIds.length;
  const progressPct = Math.round((completedCount / total) * 100);

  const topics = useMemo(
    () => Array.from(new Set(SECURITY_CHECKUP_ITEMS.map((i) => i.topic))),
    []
  );

  const uncheckedItems = useMemo(
    () => SECURITY_CHECKUP_ITEMS.filter((i) => !checkup.checkedIds.includes(i.id)),
    [checkup.checkedIds]
  );

  const handleSaveSnapshot = async () => {
    await recordAnalysis({
      module: 'security-checkup',
      moduleLabel: 'Security Checkup',
      action: 'Saved digital safety self-assessment',
      target: `${completedCount}/${total} safeguards verified (${progressPct}%)`,
      riskLevel: progressPct >= 80 ? 'Low Risk' : progressPct >= 45 ? 'Suspicious' : 'High Risk',
      riskScore: 100 - progressPct,
      title: `Personal Security Checkup Snapshot (${progressPct}%)`,
      summary: `User self-assessed ${completedCount} of ${total} digital safety practices across 8 security domains.`,
      indicators: uncheckedItems.slice(0, 5).map((u) => ({
        id: u.id,
        label: `Pending: ${u.title}`,
        severity: u.priority === 'Essential' ? 'medium' : 'low',
        description: u.guidance,
      })),
      findings: [
        { label: 'Completed Items', value: `${completedCount} / ${total}` },
        { label: 'Readiness Score', value: `${progressPct}%` },
        { label: 'Remaining Items', value: String(uncheckedItems.length) },
      ],
      recommendations: uncheckedItems.map((u) => `[${u.topic}] ${u.title}: ${u.guidance}`),
      limitations: [
        'Self-assessment relies on user-reported practices; CyberShield 360 does not scan or modify your operating system or accounts.',
      ],
    });
    pushToast({
      title: 'Checkup Snapshot Saved',
      description: 'Added to Reports Center & Activity History',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal Security Checkup"
        subtitle="Interactive digital safety self-assessment across passwords, MFA, recovery, updates, backups, browsing, privacy, and device hygiene."
        badge="Self-Assessment"
        actions={
          <button type="button" onClick={() => void handleSaveSnapshot()} className="cs-btn-primary text-xs">
            <Save className="h-4 w-4" />
            Save Assessment Report
          </button>
        }
      />

      <NoticeBanner variant="info" title="Honest Assessment Scope">
        This interactive checklist helps you audit and track your personal security habits locally.
        CyberShield 360 does not claim to have scanned, audited, or secured your physical device.
      </NoticeBanner>

      {/* Progress Summary */}
      <div className="cs-card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Digital Safety Readiness
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {completedCount} of {total} Safeguards Verified ({progressPct}%)
            </h2>
            {checkup.lastUpdated && (
              <p className="mt-1 text-xs text-slate-500">
                Last updated locally: {new Date(checkup.lastUpdated).toLocaleString()}
              </p>
            )}
          </div>
          <div className="w-full sm:w-64">
            <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Checklist by Topic */}
      <div className="grid gap-5 lg:grid-cols-2">
        {topics.map((topic) => {
          const items = SECURITY_CHECKUP_ITEMS.filter((i) => i.topic === topic);
          return (
            <div key={topic} className="cs-card p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{topic}</h3>
              <div className="space-y-2.5">
                {items.map((item) => {
                  const checked = checkup.checkedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleCheckupItem(item.id)}
                      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition ${
                        checked
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : 'border-slate-200 hover:border-blue-500/40 dark:border-cs-border'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              checked
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-cs-surface dark:text-slate-400">
                            {item.priority}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {item.guidance}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Personalized Recommendations */}
      <div className="cs-card p-6">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <ShieldCheck className="h-4 w-4 text-blue-500" />
          Personalized Priority Recommendations
        </h3>
        {uncheckedItems.length === 0 ? (
          <p className="text-sm text-emerald-600 dark:text-emerald-400">
            All checklist items are verified! Continue periodic reviews whenever you add new devices
            or online accounts.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {uncheckedItems.slice(0, 6).map((item) => (
              <div key={item.id} className="cs-card-elevated p-3.5">
                <p className="text-[11px] font-semibold uppercase text-blue-600 dark:text-blue-400">
                  {item.topic} • {item.priority}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.guidance}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
