import type { AnalysisIndicator, RiskLevel } from '../types/cybershield';

export interface EmailHeaderAnalysis {
  fromAddress: string;
  fromDomain: string;
  replyToAddress: string;
  replyToDomain: string;
  returnPathAddress: string;
  returnPathDomain: string;
  subject: string;
  date: string;
  messageId: string;
  receivedHops: string[];
  spfStatus: string;
  dkimStatus: string;
  dmarcStatus: string;
  riskLevel: RiskLevel;
  riskScore: number;
  indicators: AnalysisIndicator[];
  findings: Array<{ label: string; value: string }>;
  recommendations: string[];
  limitations: string[];
}

function extractEmailAndDomain(raw: string): { address: string; domain: string } {
  if (!raw) return { address: 'Not present in headers', domain: '' };
  const angleMatch = raw.match(/<([^>\s]+@[^>\s]+)>/);
  const plainMatch = raw.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const address = (angleMatch?.[1] || plainMatch?.[1] || raw).trim();
  const atIndex = address.lastIndexOf('@');
  const domain = atIndex >= 0 ? address.slice(atIndex + 1).toLowerCase().replace(/[>;]/g, '') : '';
  return { address, domain };
}

function parseHeaderMap(rawHeaders: string): {
  single: Record<string, string>;
  received: string[];
  authResults: string[];
} {
  // Unfold RFC 5322 folded header lines
  const unfolded = rawHeaders.replace(/\r?\n[ \t]+/g, ' ');
  const lines = unfolded.split(/\r?\n/);

  const single: Record<string, string> = {};
  const received: string[] = [];
  const authResults: string[] = [];

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const name = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();
    if (!value) continue;

    if (name === 'received') {
      received.push(value);
    } else if (name === 'authentication-results' || name === 'arc-authentication-results') {
      authResults.push(value);
    } else if (!single[name]) {
      single[name] = value;
    }
  }

  return { single, received, authResults };
}

function detectAuthProtocol(
  authText: string,
  protocol: 'spf' | 'dkim' | 'dmarc',
  receivedSpf?: string,
  hasDkimSignature?: boolean
): { status: string; state: 'pass' | 'fail' | 'missing' } {
  const regex = new RegExp(`\\b${protocol}=(pass|fail|softfail|neutral|none|temperror|permerror)\\b`, 'i');
  const match = authText.match(regex);
  if (match) {
    const outcome = match[1].toLowerCase();
    if (outcome === 'pass') return { status: `Pass (${protocol.toUpperCase()}=pass)`, state: 'pass' };
    return { status: `${outcome.toUpperCase()} (${protocol.toUpperCase()}=${outcome})`, state: 'fail' };
  }
  if (protocol === 'spf' && receivedSpf) {
    const spfWord = receivedSpf.trim().split(/\s+/)[0].toLowerCase();
    if (spfWord === 'pass') return { status: 'Pass (from Received-SPF)', state: 'pass' };
    if (['fail', 'softfail', 'neutral', 'permerror'].includes(spfWord)) {
      return { status: `${spfWord.toUpperCase()} (from Received-SPF)`, state: 'fail' };
    }
  }
  if (protocol === 'dkim' && hasDkimSignature) {
    return {
      status: 'DKIM-Signature present, but Authentication-Results verdict is absent',
      state: 'missing',
    };
  }
  return { status: 'Not present / Unverified in provided headers', state: 'missing' };
}

export function analyzeEmailHeaders(rawHeaders: string): { ok: true; result: EmailHeaderAnalysis } | { ok: false; error: string } {
  const trimmed = rawHeaders.trim();
  if (!trimmed || !trimmed.includes(':')) {
    return { ok: false, error: 'Paste raw RFC-5322 email headers (e.g., From:, Received:, Authentication-Results:).' };
  }

  const { single, received, authResults } = parseHeaderMap(trimmed);
  const fromRaw = single['from'] || '';
  const replyToRaw = single['reply-to'] || '';
  const returnPathRaw = single['return-path'] || '';

  const from = extractEmailAndDomain(fromRaw);
  const replyTo = extractEmailAndDomain(replyToRaw);
  const returnPath = extractEmailAndDomain(returnPathRaw);

  const authCombined = authResults.join(' | ');
  const spf = detectAuthProtocol(authCombined, 'spf', single['received-spf']);
  const dkim = detectAuthProtocol(authCombined, 'dkim', undefined, Boolean(single['dkim-signature']));
  const dmarc = detectAuthProtocol(authCombined, 'dmarc');

  const indicators: AnalysisIndicator[] = [];
  let score = 0;

  // Display name spoofing check (e.g., "user@trusted.com" <attacker@other.com>)
  if (fromRaw && from.domain) {
    const displayPart = fromRaw.split('<')[0] || '';
    const embeddedEmail = displayPart.match(/[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (embeddedEmail && embeddedEmail[1].toLowerCase() !== from.domain) {
      score += 35;
      indicators.push({
        id: 'display-name-spoof',
        label: 'Display Name Contains Different Email Domain',
        severity: 'high',
        description: `The sender display name contains "@${embeddedEmail[1]}", while the actual From address uses "@${from.domain}".`,
      });
    }
  }

  // From vs Reply-To mismatch
  if (from.domain && replyTo.domain && from.domain !== replyTo.domain) {
    score += 28;
    indicators.push({
      id: 'reply-to-mismatch',
      label: 'From and Reply-To Domains Differ',
      severity: 'high',
      description: `Displayed sender is "${from.domain}", but replies are directed to "${replyTo.domain}".`,
    });
  }

  // From vs Return-Path mismatch
  if (
    from.domain &&
    returnPath.domain &&
    from.domain !== returnPath.domain &&
    !returnPath.domain.endsWith(`.${from.domain}`)
  ) {
    score += 12;
    indicators.push({
      id: 'return-path-mismatch',
      label: 'Return-Path Differs From Visible From Domain',
      severity: 'low',
      description: `Bounce/envelope domain is "${returnPath.domain}" vs visible From "${from.domain}". While some third-party mailers do this legitimately, it also appears in spoofing.`,
    });
  }

  if (spf.state === 'fail') {
    score += 25;
    indicators.push({
      id: 'spf-fail',
      label: `SPF Check Failed (${spf.status})`,
      severity: 'high',
      description: 'The sending server IP was not authorized by the domain SPF record.',
    });
  } else if (spf.state === 'missing') {
    indicators.push({
      id: 'spf-missing',
      label: 'SPF Evidence Absent',
      severity: 'info',
      description: 'No SPF verification header was included; CyberShield 360 cannot confirm SPF pass or fail.',
    });
  }

  if (dkim.state === 'fail') {
    score += 25;
    indicators.push({
      id: 'dkim-fail',
      label: `DKIM Verification Failed (${dkim.status})`,
      severity: 'high',
      description: 'The cryptographic DKIM signature failed verification, suggesting tampering or spoofing.',
    });
  } else if (dkim.state === 'missing') {
    indicators.push({
      id: 'dkim-missing',
      label: 'DKIM Verdict Unavailable',
      severity: 'info',
      description: 'No verified DKIM pass/fail result was found in Authentication-Results.',
    });
  }

  if (dmarc.state === 'fail') {
    score += 25;
    indicators.push({
      id: 'dmarc-fail',
      label: `DMARC Policy Failed (${dmarc.status})`,
      severity: 'high',
      description: 'The message failed DMARC alignment/authentication checks.',
    });
  } else if (dmarc.state === 'missing') {
    indicators.push({
      id: 'dmarc-missing',
      label: 'DMARC Result Unavailable',
      severity: 'info',
      description: 'No DMARC authentication result was included in the pasted headers.',
    });
  }

  if (!single['message-id']) {
    score += 10;
    indicators.push({
      id: 'missing-msgid',
      label: 'Missing Message-ID Header',
      severity: 'low',
      description: 'Standard mail servers usually assign a unique Message-ID header.',
    });
  }

  const clampedScore = Math.min(100, score);
  const riskLevel: RiskLevel =
    clampedScore >= 50 ? 'High Risk' : clampedScore >= 20 ? 'Suspicious' : 'Low Risk';

  const recommendations =
    riskLevel === 'High Risk' || riskLevel === 'Suspicious'
      ? [
          'Do not reply directly or click embedded links until you verify the sender out-of-band.',
          'Check if your organization has strict DMARC enforcement enabled.',
        ]
      : [
          'Verify whether SPF, DKIM, and DMARC all report explicit "pass" in complete headers.',
          'Still evaluate message urgency, links, and attachments carefully.',
        ];

  return {
    ok: true,
    result: {
      fromAddress: from.address,
      fromDomain: from.domain || 'Unavailable',
      replyToAddress: replyToRaw ? replyTo.address : 'Not specified',
      replyToDomain: replyTo.domain || 'N/A',
      returnPathAddress: returnPathRaw ? returnPath.address : 'Not specified',
      returnPathDomain: returnPath.domain || 'N/A',
      subject: single['subject'] || 'Not present in headers',
      date: single['date'] || 'Not present in headers',
      messageId: single['message-id'] || 'Not present in headers',
      receivedHops: received,
      spfStatus: spf.status,
      dkimStatus: dkim.status,
      dmarcStatus: dmarc.status,
      riskLevel,
      riskScore: clampedScore,
      indicators,
      findings: [
        { label: 'From', value: from.address },
        { label: 'Reply-To', value: replyToRaw ? replyTo.address : 'Not specified' },
        { label: 'Return-Path', value: returnPathRaw ? returnPath.address : 'Not specified' },
        { label: 'SPF', value: spf.status },
        { label: 'DKIM', value: dkim.status },
        { label: 'DMARC', value: dmarc.status },
        { label: 'Received Hops', value: String(received.length) },
      ],
      recommendations,
      limitations: [
        'Analysis is based strictly on the headers you pasted; CyberShield 360 never asks for email passwords or mailbox access.',
        'When Authentication-Results headers are absent, authentication pass/fail cannot be determined.',
        'Headers earlier in a relay chain can theoretically be forged before reaching your trusted receiving mail server.',
      ],
    },
  };
}
