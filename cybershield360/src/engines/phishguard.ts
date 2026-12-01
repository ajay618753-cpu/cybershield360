import type { AnalysisIndicator, RiskLevel } from '../types/cybershield';

export interface PhishGuardResult {
  originalInput: string;
  normalizedUrl: string;
  hostname: string;
  protocol: string;
  port: string;
  pathAndQuery: string;
  riskScore: number;
  riskLevel: RiskLevel;
  indicators: AnalysisIndicator[];
  findings: Array<{ label: string; value: string }>;
  recommendations: string[];
  limitations: string[];
  analyzedAt: string;
}

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  's.id',
  'tiny.cc',
  'bl.ink',
]);

const SUSPICIOUS_TLDS = new Set([
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'zip',
  'mov',
  'top',
  'xyz',
  'click',
  'work',
  'support',
  'loan',
]);

const LOOKALIKE_PATTERNS: Array<{ pattern: RegExp; brand: string }> = [
  { pattern: /micr[o0]s[o0]ft|mircosoft/i, brand: 'Microsoft' },
  { pattern: /paypa[l1]|p[a@]ypal/i, brand: 'PayPal' },
  { pattern: /g[o0]{2}gle|g00g1e/i, brand: 'Google' },
  { pattern: /amaz[o0]n|arnazon/i, brand: 'Amazon' },
  { pattern: /app[l1]e|appie/i, brand: 'Apple' },
  { pattern: /netf[l1]ix/i, brand: 'Netflix' },
  { pattern: /faceb[o0]{2}k/i, brand: 'Facebook' },
  { pattern: /instagr[a@]m/i, brand: 'Instagram' },
];

const OFFICIAL_BRAND_DOMAINS = new Set([
  'microsoft.com',
  'paypal.com',
  'google.com',
  'amazon.com',
  'apple.com',
  'netflix.com',
  'facebook.com',
  'instagram.com',
]);

const SENSITIVE_PATH_KEYWORDS = [
  'login',
  'signin',
  'verify',
  'verification',
  'update',
  'secure',
  'security',
  'account',
  'password',
  'reset',
  'wallet',
  'confirm',
  'billing',
  'suspend',
  'unlock',
  'webscr',
];

function isIpHostname(hostname: string): boolean {
  const clean = hostname.replace(/^\[|\]$/g, '');
  const ipv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(clean);
  const ipv6 = clean.includes(':');
  return ipv4 || ipv6;
}

function getRegistrableDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  return parts.slice(-2).join('.');
}

export function analyzeUrl(rawInput: string): { ok: true; result: PhishGuardResult } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a URL or domain to analyze.' };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      ok: false,
      error: 'Executable or local schemes (javascript:, data:, file:) are unsafe and unsupported.',
    };
  }

  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'URLs cannot contain whitespace characters.' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { ok: false, error: 'Invalid URL syntax. Check domain formatting and try again.' };
  }

  if (!parsed.hostname || (!parsed.hostname.includes('.') && !isIpHostname(parsed.hostname) && parsed.hostname !== 'localhost')) {
    return { ok: false, error: 'Enter a valid domain name (e.g., example.com) or IP address.' };
  }

  const indicators: AnalysisIndicator[] = [];
  let score = 0;

  const hostname = parsed.hostname.toLowerCase();
  const fullUrl = parsed.toString();
  const pathAndQuery = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  const registrable = getRegistrableDomain(hostname);

  // 1. Protocol check (only if user explicitly entered http:// or if protocol remained http)
  const explicitHttps = /^https:\/\//i.test(trimmed);
  const explicitHttp = /^http:\/\//i.test(trimmed);
  if (explicitHttp || (!explicitHttps && parsed.protocol === 'http:')) {
    score += explicitHttp ? 18 : 10;
    indicators.push({
      id: 'protocol-http',
      label: explicitHttp ? 'Unencrypted HTTP Protocol' : 'No HTTPS Protocol Specified',
      severity: explicitHttp ? 'medium' : 'low',
      description: explicitHttp
        ? 'The URL explicitly uses HTTP instead of HTTPS. Data transmitted over HTTP can be intercepted or tampered with.'
        : 'No protocol was provided; if the destination defaults to HTTP without HTTPS redirect, traffic lacks transport encryption.',
      evidence: parsed.protocol,
    });
  }

  // 2. IP-based hostname
  if (isIpHostname(hostname)) {
    score += 28;
    indicators.push({
      id: 'ip-hostname',
      label: 'Raw IP Address Hostname',
      severity: 'high',
      description:
        'Using a raw IP address instead of a registered domain name is a common technique to evade domain reputation checks.',
      evidence: hostname,
    });
  }

  // 3. Misleading @ symbol (userinfo in authority)
  if (parsed.username || parsed.password || trimmed.includes('@')) {
    score += 30;
    indicators.push({
      id: 'at-symbol',
      label: 'Misleading "@" Credential/Authority Syntax',
      severity: 'high',
      description:
        'Everything before "@" in a URL authority is treated as username metadata, while the browser actually connects to the host after "@". Attackers abuse this to disguise the true destination.',
      evidence: trimmed.slice(0, 80),
    });
  }

  // 4. Punycode / IDN homograph check
  if (hostname.includes('xn--')) {
    score += 25;
    indicators.push({
      id: 'punycode',
      label: 'Punycode (xn--) Internationalized Domain',
      severity: 'high',
      description:
        'Punycode domains convert non-ASCII characters into ASCII. While legitimate for international domains, they are frequently abused for lookalike homograph phishing.',
      evidence: hostname,
    });
  }

  // 5. URL shortener
  if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(registrable)) {
    score += 20;
    indicators.push({
      id: 'url-shortener',
      label: 'URL Shortener Service Detected',
      severity: 'medium',
      description:
        'Shortened links hide the true destination domain until a redirect occurs. CyberShield 360 does not automatically follow untrusted redirects.',
      evidence: hostname,
    });
  }

  // 6. Excessive subdomains
  const labels = hostname.split('.').filter(Boolean);
  if (!isIpHostname(hostname) && labels.length >= 4) {
    const pts = labels.length >= 5 ? 20 : 12;
    score += pts;
    indicators.push({
      id: 'excessive-subdomains',
      label: `Excessive Subdomains (${labels.length} domain labels)`,
      severity: labels.length >= 5 ? 'high' : 'medium',
      description:
        'Phishing URLs often prepend familiar brand words as subdomains in front of an unrelated registrable domain.',
      evidence: `${hostname} (registrable base: ${registrable})`,
    });
  }

  // 7. Suspicious length
  if (fullUrl.length > 75) {
    const severe = fullUrl.length > 130;
    score += severe ? 16 : 8;
    indicators.push({
      id: 'long-url',
      label: `Extended URL Length (${fullUrl.length} characters)`,
      severity: severe ? 'medium' : 'low',
      description:
        'Unusually long URLs are often used to obscure suspicious query parameters, redirects, or embedded tracking payloads.',
      evidence: `${fullUrl.length} characters`,
    });
  }

  // 8. Suspicious non-standard port
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    score += 18;
    indicators.push({
      id: 'non-standard-port',
      label: `Non-Standard Port (:${parsed.port})`,
      severity: 'medium',
      description:
        'Standard consumer and enterprise web portals normally operate on ports 80/443 without exposing explicit port numbers.',
      evidence: `:${parsed.port}`,
    });
  }

  // 9. Unusual encoding
  const encodedMatches = fullUrl.match(/%[0-9a-fA-F]{2}/g) || [];
  if (fullUrl.includes('%25') || encodedMatches.length >= 5) {
    score += 16;
    indicators.push({
      id: 'unusual-encoding',
      label: 'Heavy or Double Percent-Encoding',
      severity: 'medium',
      description:
        'Repeated or double-encoded characters (%25xx) can obscure phishing paths or bypass naive keyword filters.',
      evidence: `${encodedMatches.length} encoded sequences`,
    });
  }

  // 10. Suspicious hostname patterns (brand lookalike, many hyphens, risky TLD)
  const hyphenCount = (hostname.match(/-/g) || []).length;
  if (hyphenCount >= 3) {
    score += 12;
    indicators.push({
      id: 'hyphenated-host',
      label: `Heavily Hyphenated Hostname (${hyphenCount} hyphens)`,
      severity: 'medium',
      description:
        'Multiple hyphens in a domain name frequently appear in generated phishing domains mimicking corporate portals.',
      evidence: hostname,
    });
  }

  const tld = labels[labels.length - 1] || '';
  if (!isIpHostname(hostname) && SUSPICIOUS_TLDS.has(tld)) {
    score += 12;
    indicators.push({
      id: 'risky-tld',
      label: `Higher-Risk Top-Level Domain (.${tld})`,
      severity: 'low',
      description:
        `The .${tld} TLD is frequently observed in disposable or low-cost phishing campaigns, though legitimate sites can also use it.`,
      evidence: `.${tld}`,
    });
  }

  if (!OFFICIAL_BRAND_DOMAINS.has(registrable)) {
    for (const item of LOOKALIKE_PATTERNS) {
      if (item.pattern.test(hostname)) {
        score += 28;
        indicators.push({
          id: `lookalike-${item.brand.toLowerCase()}`,
          label: `Potential ${item.brand} Lookalike / Impersonation`,
          severity: 'high',
          description: `The hostname references or mimics "${item.brand}" while resolving under registrable domain "${registrable}".`,
          evidence: hostname,
        });
        break;
      }
    }
  }

  // 11. Suspicious path & query patterns
  const lowerPath = pathAndQuery.toLowerCase();
  const matchedKeywords = SENSITIVE_PATH_KEYWORDS.filter((kw) => lowerPath.includes(kw));
  if (matchedKeywords.length >= 2) {
    score += 16;
    indicators.push({
      id: 'sensitive-path-keywords',
      label: 'Multiple Credential / Urgency Keywords in Path',
      severity: 'medium',
      description:
        'The URL path or query combines multiple account-action terms often used in credential-harvesting links.',
      evidence: matchedKeywords.join(', '),
    });
  } else if (matchedKeywords.length === 1 && !explicitHttps) {
    score += 8;
    indicators.push({
      id: 'sensitive-path-single',
      label: 'Account-Action Keyword Without Verified HTTPS',
      severity: 'low',
      description: `Path contains "${matchedKeywords[0]}" without an explicit HTTPS scheme.`,
      evidence: matchedKeywords[0],
    });
  }

  if (/\.(exe|scr|bat|vbs|msi|apk)(\?|$)/i.test(parsed.pathname)) {
    score += 28;
    indicators.push({
      id: 'executable-download',
      label: 'Direct Executable / Installer Path',
      severity: 'high',
      description:
        'The URL path points directly to an executable or mobile package extension, which poses elevated malware risk if untrusted.',
      evidence: parsed.pathname,
    });
  }

  if (/[?&](redirect|next|url|return|goto|continue)=https?%3a/i.test(fullUrl)) {
    score += 15;
    indicators.push({
      id: 'open-redirect-param',
      label: 'Nested Redirect URL Parameter',
      severity: 'medium',
      description:
        'Contains an embedded redirect target in query parameters, a pattern sometimes abused in open-redirect phishing chains.',
      evidence: parsed.search.slice(0, 80),
    });
  }

  const clampedScore = Math.min(100, score);
  const riskLevel: RiskLevel =
    clampedScore >= 50 ? 'High Risk' : clampedScore >= 20 ? 'Suspicious' : 'Low Risk';

  const recommendations: string[] = [];
  if (riskLevel === 'High Risk') {
    recommendations.push(
      'Do not open this link, download attachments, or enter credentials.',
      'If the link claims to be from a known organization, open a new browser tab and navigate to the official domain directly.',
      'Report the suspicious URL to your IT/security team or institutional helpdesk.'
    );
  } else if (riskLevel === 'Suspicious') {
    recommendations.push(
      'Verify the sender and registrable domain independently before interacting with the page.',
      'Avoid signing in or entering payment details unless you confirm the exact domain ownership.'
    );
  } else {
    recommendations.push(
      'No major lexical red flags were detected, but always verify the sender context before trusting a link.',
      'Check for the padlock/HTTPS certificate and exact domain spelling in your browser address bar.'
    );
  }

  return {
    ok: true,
    result: {
      originalInput: trimmed,
      normalizedUrl: fullUrl,
      hostname,
      protocol: parsed.protocol.replace(':', '').toUpperCase(),
      port: parsed.port || (parsed.protocol === 'https:' ? '443 (default)' : '80 (default)'),
      pathAndQuery: pathAndQuery || '/',
      riskScore: clampedScore,
      riskLevel,
      indicators,
      findings: [
        { label: 'Normalized URL', value: fullUrl },
        { label: 'Hostname', value: hostname },
        { label: 'Registrable Base', value: isIpHostname(hostname) ? 'IP Literal' : registrable },
        { label: 'Protocol', value: parsed.protocol.replace(':', '').toUpperCase() },
        { label: 'Port', value: parsed.port || 'Default' },
        { label: 'Indicators Triggered', value: String(indicators.length) },
      ],
      recommendations,
      limitations: [
        'Heuristic detection only: PhishGuard evaluates deterministic lexical and structural URL patterns.',
        'CyberShield 360 never automatically visits or fetches submitted URLs to protect user safety.',
        'A "Low Risk" classification means no heuristic red flags were triggered — it is never a guarantee that a website is safe.',
        'Newly registered benign-looking domains or compromised legitimate sites require external threat-intelligence feeds to detect.',
      ],
      analyzedAt: new Date().toISOString(),
    },
  };
}
