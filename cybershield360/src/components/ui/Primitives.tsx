import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { RiskLevel } from '../../types/cybershield';

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-cs-border sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          {badge && (
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-600 dark:text-blue-400">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function RiskBadge({ level }: { level: RiskLevel | 'Completed' }) {
  const styles: Record<string, string> = {
    'Low Risk':
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    Completed:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    Suspicious:
      'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    'High Risk':
      'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400',
    Informational:
      'border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[level] || styles.Informational}`}
    >
      {level === 'Low Risk' || level === 'Completed' ? (
        <ShieldCheck className="h-3.5 w-3.5" />
      ) : level === 'Suspicious' ? (
        <AlertTriangle className="h-3.5 w-3.5" />
      ) : level === 'High Risk' ? (
        <ShieldAlert className="h-3.5 w-3.5" />
      ) : (
        <Info className="h-3.5 w-3.5" />
      )}
      {level}
    </span>
  );
}

export function SampleDataBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
      Sample Demo Data
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cs-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-500 dark:border-cs-border dark:bg-cs-elevated dark:text-slate-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function NoticeBanner({
  variant = 'info',
  title,
  children,
}: {
  variant?: 'info' | 'warning' | 'success' | 'error';
  title?: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: 'border-blue-500/30 bg-blue-500/10 text-blue-800 dark:text-blue-200',
    warning: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200',
    success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
    error: 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200',
  };
  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'warning' || variant === 'error'
        ? AlertTriangle
        : Info;

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles[variant]}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-xs leading-relaxed opacity-90 sm:text-sm">{children}</div>
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`cs-card flex max-h-[90vh] w-full ${maxWidth} flex-col overflow-hidden shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-cs-border">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-cs-elevated dark:hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'blue',
}: {
  label: string;
  value: string | number;
  subtext: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'blue' | 'cyan' | 'emerald' | 'amber';
}) {
  const accentMap = {
    blue: 'text-blue-600 bg-blue-500/10 border-blue-500/20 dark:text-blue-400',
    cyan: 'text-cyan-600 bg-cyan-500/10 border-cyan-500/20 dark:text-cyan-400',
    emerald: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20 dark:text-emerald-400',
    amber: 'text-amber-600 bg-amber-500/10 border-amber-500/20 dark:text-amber-400',
  };

  return (
    <div className="cs-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{subtext}</p>
        </div>
        <div className={`rounded-lg border p-2.5 ${accentMap[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
