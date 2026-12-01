import type { ActivityRecord, AnalysisReport } from '../types/cybershield';

const nowMinusHours = (hours: number) =>
  new Date(Date.now() - hours * 3600 * 1000).toISOString();

export const SAMPLE_DEMO_REPORTS: AnalysisReport[] = [
  {
    id: 'sample-report-phish-1',
    title: 'Sample PhishGuard URL Analysis: Credential Lookalike',
    module: 'phishguard',
    moduleLabel: 'PhishGuard',
    createdAt: nowMinusHours(18),
    inputSummary: 'http://login.micr0soft-security-verify.example.com:8080/auth?session=reset',
    riskLevel: 'High Risk',
    riskScore: 84,
    summary:
      'Sample demonstration report showing how PhishGuard flags unencrypted HTTP, lookalike brand substitution (micr0soft), non-standard port 8080, and credential-themed query paths.',
    indicators: [
      {
        id: 'http-only',
        label: 'Unencrypted HTTP Protocol',
        severity: 'medium',
        description: 'The URL uses HTTP rather than HTTPS, meaning traffic is not transport-encrypted.',
      },
      {
        id: 'non-standard-port',
        label: 'Non-Standard Port (8080)',
        severity: 'medium',
        description: 'Legitimate sign-in portals rarely require explicit port numbers such as :8080.',
      },
      {
        id: 'brand-lookalike',
        label: 'Potential Brand Typosquatting Pattern',
        severity: 'high',
        description: 'Hostname contains digit-substituted brand pattern ("micr0soft") combined with security/verify wording.',
      },
    ],
    findings: [
      { label: 'Normalized Host', value: 'login.micr0soft-security-verify.example.com' },
      { label: 'Protocol', value: 'HTTP (Insecure)' },
      { label: 'Port', value: '8080' },
      { label: 'Detection Basis', value: 'Deterministic Heuristic Analysis (Sample Demo)' },
    ],
    recommendations: [
      'Do not enter credentials or personal information on this URL.',
      'Navigate to official services using saved bookmarks instead of link parameters.',
    ],
    limitations: [
      'This is clearly marked SAMPLE DEMO DATA for judge evaluation.',
      'PhishGuard uses deterministic lexical heuristics and does not probe live page contents.',
    ],
    isSample: true,
  },
  {
    id: 'sample-report-truthlens-1',
    title: 'Sample TruthLens Inspection: Social Media Image',
    module: 'truthlens',
    moduleLabel: 'TruthLens',
    createdAt: nowMinusHours(12),
    inputSummary: 'sample-press-photo.png (1280 × 720, PNG, 412 KB)',
    riskLevel: 'Informational',
    summary:
      'Sample demonstration report illustrating local image property and EXIF metadata inspection when an image has been stripped of camera metadata.',
    indicators: [
      {
        id: 'missing-exif',
        label: 'No EXIF Camera Metadata Found',
        severity: 'info',
        description:
          'Camera make, model, and capture timestamp are absent. Note: most messaging apps and social platforms strip EXIF metadata automatically.',
      },
      {
        id: 'alpha-present',
        label: 'Alpha Transparency Channel Present',
        severity: 'low',
        description: 'PNG header indicates RGBA color type with transparency support, common in edited graphics.',
      },
    ],
    findings: [
      { label: 'Format', value: 'PNG' },
      { label: 'Dimensions', value: '1280 × 720 px' },
      { label: 'EXIF Status', value: 'Unavailable / Stripped' },
    ],
    recommendations: [
      'Verify image provenance through reverse image search and trusted news sources.',
      'Remember that missing metadata alone does not prove manipulation or AI generation.',
    ],
    limitations: [
      'This is clearly marked SAMPLE DEMO DATA for judge evaluation.',
      'TruthLens inspects technical properties and metadata; it does not claim definitive deepfake detection.',
    ],
    isSample: true,
  },
  {
    id: 'sample-report-email-1',
    title: 'Sample Email Header Analysis: Reply-To Mismatch',
    module: 'email-security',
    moduleLabel: 'Email Security',
    createdAt: nowMinusHours(6),
    inputSummary: 'From: billing@example-portal.com | Reply-To: urgent-pay@mail-external.test',
    riskLevel: 'Suspicious',
    riskScore: 62,
    summary:
      'Sample demonstration report showing header parsing where From and Reply-To domains diverge and DMARC policy evidence is missing.',
    indicators: [
      {
        id: 'reply-to-mismatch',
        label: 'From / Reply-To Domain Mismatch',
        severity: 'high',
        description: 'Replies are routed to a completely different domain than the displayed sender address.',
      },
      {
        id: 'dmarc-absent',
        label: 'DMARC Result Not Present in Headers',
        severity: 'medium',
        description: 'No Authentication-Results DMARC pass record was found in the provided header sample.',
      },
    ],
    findings: [
      { label: 'From Domain', value: 'example-portal.com' },
      { label: 'Reply-To Domain', value: 'mail-external.test' },
      { label: 'SPF', value: 'softfail (sample header)' },
    ],
    recommendations: [
      'Verify any payment or account request through an independent phone number or official portal.',
    ],
    limitations: [
      'This is clearly marked SAMPLE DEMO DATA for judge evaluation.',
    ],
    isSample: true,
  },
];

export const SAMPLE_DEMO_ACTIVITIES: ActivityRecord[] = [
  {
    id: 'sample-act-1',
    module: 'phishguard',
    moduleLabel: 'PhishGuard',
    action: 'Analyzed suspicious URL',
    target: 'http://login.micr0soft-security-verify.example.com:8080/auth',
    status: 'High Risk',
    createdAt: nowMinusHours(18),
    reportId: 'sample-report-phish-1',
    isSample: true,
  },
  {
    id: 'sample-act-2',
    module: 'truthlens',
    moduleLabel: 'TruthLens',
    action: 'Inspected image metadata',
    target: 'sample-press-photo.png',
    status: 'Informational',
    createdAt: nowMinusHours(12),
    reportId: 'sample-report-truthlens-1',
    isSample: true,
  },
  {
    id: 'sample-act-3',
    module: 'email-security',
    moduleLabel: 'Email Security',
    action: 'Parsed email authentication headers',
    target: 'From: billing@example-portal.com',
    status: 'Suspicious',
    createdAt: nowMinusHours(6),
    reportId: 'sample-report-email-1',
    isSample: true,
  },
];
