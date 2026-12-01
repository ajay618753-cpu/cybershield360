import { useMemo, useState } from 'react';
import { Download, Eye, History, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EmptyState,
  Modal,
  PageHeader,
  RiskBadge,
  SampleDataBadge,
} from '../components/ui/Primitives';
import type { ActivityRecord } from '../types/cybershield';

export function ActivityHistoryPage() {
  const { activities, deleteActivity, pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selected, setSelected] = useState<ActivityRecord | null>(null);

  const modules = useMemo(
    () => ['All', ...Array.from(new Set(activities.map((a) => a.moduleLabel)))],
    [activities]
  );

  const filtered = useMemo(() => {
    const terms = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return activities.filter((a) => {
      const haystack = `${a.action} ${a.target} ${a.moduleLabel} ${a.status} ${a.details || ''}`.toLocaleLowerCase();
      const matchQ = terms.length === 0 || terms.every((t) => haystack.includes(t));
      const matchMod = moduleFilter === 'All' || a.moduleLabel === moduleFilter;
      const matchDate = !dateFilter || a.createdAt.startsWith(dateFilter);
      return matchQ && matchMod && matchDate;
    });
  }, [activities, dateFilter, moduleFilter, search]);

  const exportHistoryJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield360-activity-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Activity History Exported', variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity History"
        subtitle="Centralized chronological log of URL analyses, image inspections, QR scans, hashes, and training completions."
        badge={`${activities.length} Event(s)`}
        actions={
          <button
            type="button"
            onClick={exportHistoryJson}
            disabled={filtered.length === 0}
            className="cs-btn-secondary text-xs"
          >
            <Download className="h-4 w-4" />
            Export Filtered JSON
          </button>
        }
      />

      <div className="cs-card grid gap-3 p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions or targets..."
            className="cs-input pl-9"
            aria-label="Search activity history"
          />
        </div>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="cs-input"
          aria-label="Filter activity by module"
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
          aria-label="Filter activity by date"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No activity records match your filter"
          description="Completed actions across PhishGuard, TruthLens, QR Shield, File Intelligence, CyberRange, and Checkup appear here."
        />
      ) : (
        <div className="cs-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-cs-border dark:bg-cs-surface dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Module</th>
                  <th className="px-4 py-3 font-semibold">Action & Target</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-cs-border">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-cs-elevated/40">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span>{item.moduleLabel}</span>
                        {item.isSample && <SampleDataBadge />}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{item.action}</p>
                      <p className="truncate font-mono text-[11px] text-slate-500">{item.target}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <RiskBadge level={item.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-500 dark:hover:bg-cs-surface"
                          aria-label="Inspect record details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteActivity(item.id)}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-cs-surface"
                          aria-label="Delete activity record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Activity Record Details"
        maxWidth="max-w-lg"
      >
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900 dark:text-white">
                {selected.moduleLabel}
              </span>
              <RiskBadge level={selected.status} />
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              <strong>Action:</strong> {selected.action}
            </p>
            <div className="cs-card-elevated p-3">
              <p className="text-[11px] uppercase text-slate-500">Target</p>
              <p className="mt-1 break-all font-mono text-slate-900 dark:text-white">
                {selected.target}
              </p>
            </div>
            {selected.details && (
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Details:</strong> {selected.details}
              </p>
            )}
            <p className="text-slate-500">
              Recorded: {new Date(selected.createdAt).toLocaleString()}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
