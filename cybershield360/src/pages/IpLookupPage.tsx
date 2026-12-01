import React, { useState } from 'react';
import { Globe, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

interface IpLookupResponse {
  ip: string;
  version: 'IPv4' | 'IPv6';
  isPrivateOrReserved: boolean;
  classification: string;
  country: string | null;
  countryCode?: string | null;
  region: string | null;
  city: string | null;
  isp: string | null;
  asn: string | null;
  organization: string | null;
  domain?: string | null;
  timezone: string | null;
  provider: string;
  checkedAt: string;
  notice?: string;
}

export function IpLookupPage() {
  const { recordAnalysis, pushToast } = useApp();
  const [ipInput, setIpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IpLookupResponse | null>(null);

  const handleLookup = async (e?: React.FormEvent, preset?: string) => {
    if (e) e.preventDefault();
    const target = (preset ?? ipInput).trim();
    if (preset) setIpInput(preset);
    if (!target) {
      setError('Enter an IPv4 or IPv6 address.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/ip-lookup?ip=${encodeURIComponent(target)}`);
      const json = (await res.json()) as IpLookupResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || 'Failed to look up IP information.');
        return;
      }

      setResult(json);
      await recordAnalysis({
        module: 'ip-lookup',
        moduleLabel: 'IP Information',
        action: 'Looked up IP metadata',
        target: `${json.ip} (${json.version})`,
        riskLevel: 'Informational',
        title: `IP Information Lookup: ${json.ip}`,
        summary: json.isPrivateOrReserved
          ? `${json.ip} is a ${json.classification}.`
          : `${json.ip} (${json.version}) routed via ${json.asn || 'Unknown ASN'} (${json.country || 'Unknown region'}).`,
        indicators: [],
        findings: [
          { label: 'IP Address', value: json.ip },
          { label: 'Version', value: json.version },
          { label: 'Classification', value: json.classification },
          { label: 'Country / Region', value: [json.country, json.region].filter(Boolean).join(', ') || 'Unavailable' },
          { label: 'ISP / ASN', value: [json.isp, json.asn].filter(Boolean).join(' • ') || 'Unavailable' },
        ],
        recommendations: [
          'Treat IP geolocation as approximate network routing data rather than an exact physical address.',
        ],
        limitations: [
          'IP geolocation reflects ISP/registry allocation and can differ from actual user location due to VPNs, mobile carriers, or anycast routing.',
          'Private and reserved IP ranges have no public geolocation.',
        ],
      });

      pushToast({
        title: 'IP Lookup Complete',
        description: `${json.ip} (${json.version})`,
        variant: 'info',
      });
    } catch {
      setError('Unable to reach the IP lookup service right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="IP Information Lookup"
        subtitle="Validate IPv4/IPv6 addresses, identify private/reserved ranges, and query public network metadata."
        badge="IPv4 & IPv6"
      />

      <NoticeBanner variant="info" title="IP Geolocation Limitations">
        Public IP intelligence displays approximate country/region and Autonomous System (ASN/ISP)
        registration. It never identifies a precise street address or private individual.
      </NoticeBanner>

      <form onSubmit={(e) => void handleLookup(e)} className="cs-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="e.g. 1.1.1.1, 2606:4700:4700::1111, or 192.168.1.10"
            className="cs-input flex-1 font-mono"
            aria-label="IPv4 or IPv6 address"
          />
          <button type="submit" disabled={loading} className="cs-btn-primary shrink-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
            Lookup IP
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Examples:</span>
          {['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111', '192.168.1.1', '127.0.0.1'].map(
            (ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => void handleLookup(undefined, ex)}
                className="rounded border border-slate-200 px-2.5 py-1 font-mono text-slate-700 hover:border-blue-500/40 dark:border-cs-border dark:text-slate-300"
              >
                {ex}
              </button>
            )
          )}
        </div>
      </form>

      {error && (
        <NoticeBanner variant="error" title="Validation or Provider Error">
          {error}
        </NoticeBanner>
      )}

      {result && (
        <div className="cs-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-cs-border">
            <h3 className="font-mono text-base font-bold text-slate-900 dark:text-white">
              {result.ip}
            </h3>
            <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              {result.version} • {result.classification}
            </span>
          </div>

          {result.notice && (
            <NoticeBanner variant="warning" title="Private / Reserved Address">
              {result.notice}
            </NoticeBanner>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Country', value: result.country || 'Unavailable' },
              { label: 'Region / City', value: [result.region, result.city].filter(Boolean).join(', ') || 'Unavailable' },
              { label: 'ASN', value: result.asn || 'Unavailable' },
              { label: 'ISP', value: result.isp || 'Unavailable' },
              { label: 'Organization', value: result.organization || 'Unavailable' },
              { label: 'Timezone', value: result.timezone || 'Unavailable' },
            ].map((item) => (
              <div key={item.label} className="cs-card-elevated p-3">
                <p className="text-[11px] uppercase text-slate-500">{item.label}</p>
                <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Data Source: {result.provider} • Checked at {new Date(result.checkedAt).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}
