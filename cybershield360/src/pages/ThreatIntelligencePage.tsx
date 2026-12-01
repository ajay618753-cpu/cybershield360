import { useState } from 'react';
import { BookOpen, ExternalLink, Loader2, Radar, RefreshCw } from 'lucide-react';
import { EDUCATIONAL_THREAT_GUIDES } from '../data/threatIntelData';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

interface KevVulnerability {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
}

interface KevResponse {
  source: string;
  sourceUrl: string;
  catalogVersion: string;
  dateReleased: string | null;
  totalCount: number;
  fetchedAt: string;
  items: KevVulnerability[];
}

export function ThreatIntelligencePage() {
  const [tab, setTab] = useState<'educational' | 'live'>('educational');
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [feedData, setFeedData] = useState<KevResponse | null>(null);

  const fetchLiveFeed = async () => {
    setLoadingFeed(true);
    setFeedError(null);
    try {
      const res = await fetch('/api/threat-feeds');
      const json = (await res.json()) as KevResponse & { error?: string };
      if (!res.ok) {
        setFeedError(json.error || 'Could not retrieve the external CISA KEV catalog.');
        return;
      }
      setFeedData(json);
    } catch {
      setFeedError('Unable to connect to the live threat feed endpoint right now.');
    } finally {
      setLoadingFeed(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Threat Intelligence Center"
        subtitle="Clearly separated educational threat primers and verified external vulnerability advisories."
        badge="Zero Fabricated Maps"
      />

      <NoticeBanner variant="info" title="Clear Separation of Educational vs. Live Intelligence">
        CyberShield 360 never displays simulated attack maps or invented global threat counters.
        Educational guides below are static awareness references; live intelligence comes directly
        from the official CISA Known Exploited Vulnerabilities (KEV) catalog when fetched.
      </NoticeBanner>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('educational')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'educational'
              ? 'bg-blue-600 text-white'
              : 'cs-card text-slate-700 dark:text-slate-300'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Educational Threat Guides (6 Categories)
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('live');
            if (!feedData && !loadingFeed) void fetchLiveFeed();
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === 'live'
              ? 'bg-blue-600 text-white'
              : 'cs-card text-slate-700 dark:text-slate-300'
          }`}
        >
          <Radar className="h-4 w-4" />
          Verified Live External Feed (CISA KEV)
        </button>
      </div>

      {tab === 'educational' ? (
        <div className="grid gap-5 md:grid-cols-2">
          {EDUCATIONAL_THREAT_GUIDES.map((guide) => (
            <div key={guide.id} className="cs-card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {guide.category}
                </h3>
                <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-600 dark:text-blue-400">
                  Educational Guide
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {guide.summary}
              </p>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Common Patterns
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {guide.howItWorks.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Defensive Indicators
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {guide.defensiveIndicators.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-2.5 dark:border-cs-border">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Mitigation Checklist
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {guide.mitigationChecklist.map((item) => (
                    <li key={item}>✓ {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="cs-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                CISA Known Exploited Vulnerabilities (KEV) Catalog
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verified public JSON feed from U.S. CISA showing actively exploited CVEs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchLiveFeed()}
              disabled={loadingFeed}
              className="cs-btn-secondary text-xs"
            >
              {loadingFeed ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh Feed
            </button>
          </div>

          {loadingFeed && (
            <div className="cs-card flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              Fetching CISA KEV catalog...
            </div>
          )}

          {feedError && (
            <NoticeBanner variant="warning" title="Live Feed Unavailable">
              {feedError} The educational threat guides tab remains available offline.
            </NoticeBanner>
          )}

          {feedData && !loadingFeed && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Catalog Version: <strong>{feedData.catalogVersion}</strong> • Total Entries:{' '}
                  <strong>{feedData.totalCount}</strong> (showing latest {feedData.items.length})
                </span>
                <a
                  href={feedData.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
                >
                  Official CISA Catalog <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="space-y-3">
                {feedData.items.map((item) => (
                  <div key={item.cveID} className="cs-card space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {item.cveID}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {item.vendorProject} — {item.product}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">Added: {item.dateAdded}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {item.vulnerabilityName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {item.shortDescription}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      <strong>Required Action:</strong> {item.requiredAction} (Due: {item.dueDate})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
