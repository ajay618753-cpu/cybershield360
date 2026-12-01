import React, { useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

interface HeaderMeta {
  key: string;
  label: string;
  importance: string;
  recommendation: string;
}

const TARGET_HEADERS: HeaderMeta[] = [
  {
    key: 'content-security-policy',
    label: 'Content-Security-Policy (CSP)',
    importance: 'Restricts script, frame, and resource origins to mitigate Cross-Site Scripting (XSS) and data injection.',
    recommendation: "Define a strict default-src 'self' policy avoiding unsafe-inline scripts where possible.",
  },
  {
    key: 'strict-transport-security',
    label: 'Strict-Transport-Security (HSTS)',
    importance: 'Forces browsers to connect exclusively over HTTPS, preventing SSL-stripping downgrade attacks.',
    recommendation: 'Set Strict-Transport-Security: max-age=31536000; includeSubDomains',
  },
  {
    key: 'x-content-type-options',
    label: 'X-Content-Type-Options',
    importance: 'Prevents browsers from MIME-sniffing responses away from declared Content-Type.',
    recommendation: 'Set X-Content-Type-Options: nosniff',
  },
  {
    key: 'referrer-policy',
    label: 'Referrer-Policy',
    importance: 'Controls how much URL path/query information is shared in the Referer header across origins.',
    recommendation: 'Use strict-origin-when-cross-origin or no-referrer.',
  },
  {
    key: 'permissions-policy',
    label: 'Permissions-Policy',
    importance: 'Restricts browser capabilities such as camera, microphone, and geolocation for the document and embedded frames.',
    recommendation: 'Explicitly disable unused features, e.g., camera=(), microphone=(), geolocation=().',
  },
  {
    key: 'x-frame-options',
    label: 'X-Frame-Options',
    importance: 'Mitigates clickjacking by blocking unauthorized sites from embedding your pages inside an iframe.',
    recommendation: 'Set X-Frame-Options: DENY or SAMEORIGIN alongside CSP frame-ancestors.',
  },
];

interface ApiHeaderResponse {
  requestedUrl: string;
  finalUrl: string;
  statusCode: number;
  statusText: string;
  checkedAt: string;
  headers: Record<string, string>;
  additionalHeaders: Record<string, string>;
}

export function SecurityHeadersPage() {
  const { recordAnalysis, pushToast } = useApp();
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiHeaderResponse | null>(null);

  const handleCheck = async (e?: React.FormEvent, preset?: string) => {
    if (e) e.preventDefault();
    const target = (preset ?? urlInput).trim();
    if (preset) setUrlInput(preset);
    if (!target) {
      setError('Enter a public domain or URL (e.g., https://example.com).');
      return;
    }

    setLoading(true);
    setError(null);
    setData(null);

    try {
      const res = await fetch('/api/security-headers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target }),
      });
      const json = (await res.json()) as ApiHeaderResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to inspect headers for the requested website.');
        return;
      }

      setData(json);
      const presentCount = TARGET_HEADERS.filter((h) => Boolean(json.headers[h.key])).length;
      const missingCount = TARGET_HEADERS.length - presentCount;

      await recordAnalysis({
        module: 'security-headers',
        moduleLabel: 'Security Headers',
        action: 'Inspected HTTP response headers',
        target: json.finalUrl,
        riskLevel: missingCount >= 4 ? 'Suspicious' : 'Low Risk',
        title: `HTTP Security Headers: ${json.finalUrl}`,
        summary: `Observed ${presentCount} of ${TARGET_HEADERS.length} recommended HTTP security headers (HTTP ${json.statusCode}).`,
        indicators: TARGET_HEADERS.filter((h) => !json.headers[h.key]).map((h) => ({
          id: h.key,
          label: `Missing ${h.label}`,
          severity: 'low',
          description: h.importance,
        })),
        findings: TARGET_HEADERS.map((h) => ({
          label: h.label,
          value: json.headers[h.key] || 'Missing',
        })),
        recommendations: TARGET_HEADERS.filter((h) => !json.headers[h.key]).map(
          (h) => `${h.label}: ${h.recommendation}`
        ),
        limitations: [
          'Uses server-side HTTP request to bypass browser CORS limits while blocking private/internal IP ranges (SSRF protection).',
          'Some websites block automated HEAD/GET requests via WAFs or bot protections.',
        ],
      });

      pushToast({
        title: 'Headers Inspected',
        description: `${presentCount}/${TARGET_HEADERS.length} core headers present`,
        variant: 'success',
      });
    } catch {
      setError(
        'Serverless inspection endpoint unreachable. Ensure the app is running with Vite dev server or Vercel deployment.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="HTTP Security Headers Checker"
        subtitle="Verify real HTTP response security headers via serverless inspection to bypass browser CORS limits."
        badge="Serverless Endpoint"
      />

      <NoticeBanner variant="info" title="Honest Live Inspection">
        Requests are sent through `/api/security-headers` with SSRF safeguards blocking localhost and
        private IP ranges. Results reflect actual response headers—unavailable or blocked sites
        report honest errors.
      </NoticeBanner>

      <form onSubmit={(e) => void handleCheck(e)} className="cs-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com"
            className="cs-input flex-1 font-mono"
            aria-label="Website URL for security header check"
          />
          <button type="submit" disabled={loading} className="cs-btn-primary shrink-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Check Headers
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Examples:</span>
          {['https://example.com', 'https://www.nist.gov'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => void handleCheck(undefined, ex)}
              className="rounded border border-slate-200 px-2.5 py-1 text-slate-700 hover:border-blue-500/40 dark:border-cs-border dark:text-slate-300"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <NoticeBanner variant="error" title="Header Check Failed">
          {error}
        </NoticeBanner>
      )}

      {data && (
        <div className="space-y-4">
          <div className="cs-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div>
              <span className="text-slate-500">Final URL: </span>
              <span className="font-mono font-medium text-slate-900 dark:text-white">
                {data.finalUrl}
              </span>
            </div>
            <span className="rounded-full bg-blue-500/10 px-3 py-1 font-mono font-semibold text-blue-600 dark:text-blue-400">
              HTTP {data.statusCode} {data.statusText}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {TARGET_HEADERS.map((h) => {
              const value = data.headers[h.key];
              const present = Boolean(value);
              return (
                <div key={h.key} className="cs-card space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {h.label}
                    </h3>
                    {present ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Present
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                        <XCircle className="h-3.5 w-3.5" />
                        Missing
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{h.importance}</p>
                  {present ? (
                    <pre className="overflow-x-auto rounded bg-slate-950 p-2 font-mono text-[11px] text-cyan-300">
                      {value}
                    </pre>
                  ) : (
                    <p className="rounded bg-slate-100 p-2 text-xs text-slate-700 dark:bg-cs-surface dark:text-slate-300">
                      <strong>Recommendation:</strong> {h.recommendation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
