import { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';
import { evaluatePasswordLocally } from '../engines/passwordChecker';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function PasswordCheckerPage() {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);

  const evaluation = useMemo(() => evaluatePasswordLocally(password), [password]);

  const barColor =
    evaluation.score >= 85
      ? 'bg-emerald-500'
      : evaluation.score >= 65
        ? 'bg-cyan-500'
        : evaluation.score >= 45
          ? 'bg-amber-500'
          : 'bg-rose-500';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Password Strength Checker"
        subtitle="Real-time local password evaluation. Zero storage, zero logging, and zero network transmission."
        badge="Zero-Storage Privacy"
      />

      <NoticeBanner variant="success" title="Strict Password Privacy Guarantee">
        Passwords entered here exist only in transient React component memory during evaluation.
        They are <strong>never</strong> written to localStorage, IndexedDB, Activity History,
        Reports Center, console logs, or any server endpoint.
      </NoticeBanner>

      <div className="cs-card space-y-5 p-6">
        <div>
          <label
            htmlFor="local-password-input"
            className="mb-2 block text-sm font-medium text-slate-900 dark:text-white"
          >
            Enter a password or passphrase to test locally
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="local-password-input"
                type={visible ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="Type a password or multi-word passphrase..."
                className="cs-input pl-10 pr-10 font-mono"
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label={visible ? 'Hide password' : 'Show password'}
              >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && (
              <button
                type="button"
                onClick={() => setPassword('')}
                className="cs-btn-secondary shrink-0 text-xs"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Strength Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Classification:{' '}
              <span className="text-slate-900 dark:text-white">{evaluation.strengthLabel}</span>
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              Score: {evaluation.score}/100 • ~{evaluation.estimatedEntropyBits} bits effective entropy
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-cs-surface">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${evaluation.score}%` }}
            />
          </div>
          {password && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <strong>Estimated Resistance:</strong> {evaluation.crackResistance}
            </p>
          )}
        </div>

        {/* Character Criteria */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: `${evaluation.length} Characters (12+ ideal)`, ok: evaluation.length >= 12 },
            { label: 'Lowercase (a-z)', ok: evaluation.hasLower },
            { label: 'Uppercase (A-Z)', ok: evaluation.hasUpper },
            { label: 'Digits (0-9)', ok: evaluation.hasDigit },
            { label: 'Symbols (!@#...)', ok: evaluation.hasSymbol },
          ].map((rule) => (
            <div
              key={rule.label}
              className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
                rule.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-500 dark:border-cs-border dark:text-slate-400'
              }`}
            >
              {rule.ok ? <Check className="h-4 w-4 shrink-0" /> : <X className="h-4 w-4 shrink-0" />}
              <span>{rule.label}</span>
            </div>
          ))}
        </div>

        {/* Patterns + Suggestions */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="cs-card-elevated p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pattern Analysis
            </h3>
            {evaluation.patternsDetected.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                {password ? 'No obvious dictionary or sequential patterns detected.' : 'Waiting for input.'}
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-rose-600 dark:text-rose-400">
                {evaluation.patternsDetected.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="cs-card-elevated p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Improvement Suggestions
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              {evaluation.suggestions.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
