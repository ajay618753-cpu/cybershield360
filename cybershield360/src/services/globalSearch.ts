import { NAV_ITEMS } from '../config/navigation';
import { ACADEMY_COURSES } from '../data/academyData';
import { CYBERRANGE_SCENARIOS } from '../data/cyberRangeData';
import { INCIDENT_SCENARIOS } from '../data/incidentLabData';
import { EDUCATIONAL_THREAT_GUIDES } from '../data/threatIntelData';
import type { ActivityRecord, AnalysisReport } from '../types/cybershield';

export type SearchMatchType = 'Exact' | 'Direct' | 'Related' | 'Similar';

export interface GlobalSearchResult {
  id: string;
  label: string;
  sublabel: string;
  path: string;
  kind: 'Module' | 'Course' | 'Scenario' | 'Incident' | 'Threat Guide' | 'Report' | 'Activity';
  matchType: SearchMatchType;
  matchedVia?: string;
  score: number;
}

interface SearchableEntry {
  id: string;
  label: string;
  sublabel: string;
  path: string;
  kind: GlobalSearchResult['kind'];
  baseWeight: number;
  searchBlob: string;
  tokens: string[];
}

const SYNONYM_GROUPS: string[][] = [
  ['phish', 'phishing', 'scam', 'fraud', 'fake', 'impersonation', 'lookalike', 'typosquat', 'quishing', 'bec'],
  ['url', 'link', 'website', 'site', 'domain', 'web', 'shortener', 'redirect', 'punycode', 'http', 'https'],
  ['image', 'photo', 'picture', 'pic', 'exif', 'metadata', 'camera', 'gps', 'deepfake', 'png', 'jpeg', 'webp'],
  ['password', 'passphrase', 'credential', 'credentials', 'login', 'signin', 'entropy', 'pass'],
  ['mfa', '2fa', 'totp', 'otp', 'authenticator', 'fido', 'passkey', 'oauth', 'factor'],
  ['email', 'mail', 'header', 'headers', 'spf', 'dkim', 'dmarc', 'spoof', 'spoofing', 'inbox', 'reply'],
  ['file', 'hash', 'sha256', 'sha-256', 'checksum', 'digest', 'attachment', 'executable', 'exe', 'binary'],
  ['malware', 'virus', 'trojan', 'spyware', 'ransomware', 'ransom', 'extortion', 'worm', 'antivirus'],
  ['network', 'wifi', 'wi-fi', 'tls', 'ssl', 'certificate', 'cert', 'csp', 'hsts', 'headers', 'cors', 'ip', 'ipv4', 'ipv6', 'asn', 'geoip'],
  ['threat', 'cve', 'cisa', 'kev', 'vulnerability', 'exploit', 'advisory', 'ioc', 'indicator'],
  ['incident', 'breach', 'compromise', 'leak', 'exposure', 'containment', 'response', 'playbook', 'triage'],
  ['learn', 'learning', 'academy', 'course', 'lesson', 'quiz', 'training', 'practice', 'simulator', 'certificate'],
  ['report', 'reports', 'pdf', 'export', 'audit', 'history', 'log', 'timeline', 'activity'],
  ['privacy', 'checkup', 'checklist', 'hygiene', 'backup', 'backups', 'update', 'updates', 'settings', 'theme'],
];

const SYNONYM_LOOKUP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const existing = SYNONYM_LOOKUP.get(term) || [];
    SYNONYM_LOOKUP.set(term, Array.from(new Set([...existing, ...group])));
  }
}

function tokenize(text: string): string[] {
  return text
    .toLocaleLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

function expandTermWithSynonyms(term: string): string[] {
  const expanded = new Set<string>([term]);
  const direct = SYNONYM_LOOKUP.get(term);
  if (direct) {
    direct.forEach((s) => expanded.add(s));
  }
  // Prefix match against synonym keys for partial typing (e.g., "ransom" -> ransomware group)
  if (term.length >= 3) {
    for (const [key, group] of SYNONYM_LOOKUP.entries()) {
      if (key.startsWith(term) || term.startsWith(key)) {
        group.forEach((s) => expanded.add(s));
      }
    }
  }
  return Array.from(expanded);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[] = Array.from({ length: cols }, (_, j) => j);

  for (let i = 1; i < rows; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j < cols; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[cols - 1];
}

function buildSearchCorpus(
  reports: AnalysisReport[],
  activities: ActivityRecord[]
): SearchableEntry[] {
  const entries: SearchableEntry[] = [];

  for (const item of NAV_ITEMS) {
    const blob = [item.label, item.description, item.group, ...item.keywords].join(' ');
    entries.push({
      id: `nav-${item.id}`,
      label: item.label,
      sublabel: item.description,
      path: item.path,
      kind: 'Module',
      baseWeight: 100,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const course of ACADEMY_COURSES) {
    const lessonTitles = course.lessons.map((l) => l.title).join(' ');
    const blob = `${course.title} ${course.summary} ${course.level} ${lessonTitles} academy course certificate`;
    entries.push({
      id: `course-${course.id}`,
      label: course.title,
      sublabel: `${course.level} • ${course.durationMinutes} min`,
      path: '/learning-academy',
      kind: 'Course',
      baseWeight: 72,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const sc of CYBERRANGE_SCENARIOS) {
    const blob = `${sc.title} ${sc.category} ${sc.difficulty} ${sc.briefing} cyberrange training`;
    entries.push({
      id: `cr-${sc.id}`,
      label: sc.title,
      sublabel: `${sc.difficulty} • ${sc.category}`,
      path: '/cyberrange',
      kind: 'Scenario',
      baseWeight: 68,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const inc of INCIDENT_SCENARIOS) {
    const blob = `${inc.title} ${inc.category} ${inc.difficulty} ${inc.overview} incident response`;
    entries.push({
      id: `inc-${inc.id}`,
      label: inc.title,
      sublabel: `${inc.difficulty} • ${inc.category}`,
      path: '/incident-lab',
      kind: 'Incident',
      baseWeight: 64,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const guide of EDUCATIONAL_THREAT_GUIDES) {
    const blob = `${guide.category} ${guide.summary} ${guide.defensiveIndicators.join(' ')} threat intel`;
    entries.push({
      id: `guide-${guide.id}`,
      label: guide.category,
      sublabel: guide.summary,
      path: '/threat-intelligence',
      kind: 'Threat Guide',
      baseWeight: 60,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const r of reports) {
    const blob = `${r.title} ${r.inputSummary} ${r.moduleLabel} ${r.riskLevel} ${r.summary}`;
    entries.push({
      id: `rpt-${r.id}`,
      label: r.title,
      sublabel: `${r.moduleLabel} • ${r.riskLevel}${r.isSample ? ' (Sample)' : ''}`,
      path: '/reports',
      kind: 'Report',
      baseWeight: 82,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  for (const act of activities) {
    const blob = `${act.action} ${act.target} ${act.moduleLabel} ${act.status}`;
    entries.push({
      id: `act-${act.id}`,
      label: `${act.moduleLabel}: ${act.action}`,
      sublabel: act.target,
      path: '/history',
      kind: 'Activity',
      baseWeight: 48,
      searchBlob: blob.toLocaleLowerCase(),
      tokens: tokenize(blob),
    });
  }

  return entries;
}

export const QUICK_SEARCH_SUGGESTIONS = [
  'Phishing',
  'EXIF Metadata',
  '2FA / MFA',
  'SHA-256',
  'SPF / DMARC',
  'Ransomware',
];

export function searchPlatform(
  rawQuery: string,
  reports: AnalysisReport[],
  activities: ActivityRecord[]
): GlobalSearchResult[] {
  const normalized = rawQuery.trim().toLocaleLowerCase();
  if (!normalized) return [];

  const terms = normalized.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const corpus = buildSearchCorpus(reports, activities);
  const scored: GlobalSearchResult[] = [];

  for (const entry of corpus) {
    const lowerLabel = entry.label.toLocaleLowerCase();
    let score = 0;
    let matchType: SearchMatchType | null = null;
    let matchedVia: string | undefined;

    // 1. Exact or direct label / blob match
    if (lowerLabel === normalized) {
      score = entry.baseWeight + 140;
      matchType = 'Exact';
    } else if (lowerLabel.startsWith(normalized)) {
      score = entry.baseWeight + 105;
      matchType = 'Exact';
    } else if (terms.every((t) => entry.searchBlob.includes(t))) {
      score = entry.baseWeight + (lowerLabel.includes(normalized) ? 80 : 50);
      matchType = lowerLabel.includes(normalized) ? 'Exact' : 'Direct';
    } else {
      // 2. Synonym / Related Concept expansion per term
      let synonymHits = 0;
      let fuzzyHits = 0;
      let viaKeyword: string | undefined;

      for (const term of terms) {
        if (entry.searchBlob.includes(term)) {
          synonymHits += 1;
          continue;
        }

        const synonyms = expandTermWithSynonyms(term);
        const matchedSyn = synonyms.find(
          (syn) => syn !== term && entry.searchBlob.includes(syn)
        );
        if (matchedSyn) {
          synonymHits += 1;
          viaKeyword = matchedSyn;
          continue;
        }

        // 3. Typo-tolerant Levenshtein match for tokens >= 4 chars
        if (term.length >= 4) {
          const maxDist = term.length >= 7 ? 2 : 1;
          const fuzzyToken = entry.tokens.find(
            (tok) => Math.abs(tok.length - term.length) <= maxDist && levenshtein(term, tok) <= maxDist
          );
          if (fuzzyToken) {
            fuzzyHits += 1;
            viaKeyword = fuzzyToken;
          }
        }
      }

      if (synonymHits + fuzzyHits === terms.length) {
        if (fuzzyHits > 0 && synonymHits === 0) {
          matchType = 'Similar';
          score = entry.baseWeight + 15;
          matchedVia = viaKeyword ? `Similar to "${viaKeyword}"` : 'Similar spelling';
        } else {
          matchType = 'Related';
          score = entry.baseWeight + 25;
          matchedVia = viaKeyword ? `Related: ${viaKeyword}` : 'Related topic';
        }
      }
    }

    if (matchType) {
      scored.push({
        id: entry.id,
        label: entry.label,
        sublabel: entry.sublabel,
        path: entry.path,
        kind: entry.kind,
        matchType,
        matchedVia,
        score,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 12);
}
