export interface EducationalThreatGuide {
  id: string;
  category:
    | 'Phishing awareness'
    | 'Malware awareness'
    | 'Ransomware awareness'
    | 'Social engineering'
    | 'Data breach awareness'
    | 'Common security indicators';
  summary: string;
  howItWorks: string[];
  defensiveIndicators: string[];
  mitigationChecklist: string[];
}

export const EDUCATIONAL_THREAT_GUIDES: EducationalThreatGuide[] = [
  {
    id: 'guide-phishing',
    category: 'Phishing awareness',
    summary:
      'Deceptive messages, websites, or QR codes designed to trick users into revealing credentials, MFA codes, or payment details.',
    howItWorks: [
      'Attackers mimic trusted brands, universities, or employers using urgent or threatening language.',
      'Links often rely on lookalike domains, punycode, raw IPs, URL shorteners, or deceptive subdomains.',
    ],
    defensiveIndicators: [
      'From vs Reply-To domain discrepancies or failed SPF/DKIM/DMARC records.',
      'Unusual urgency demanding immediate account verification within hours.',
      'Non-standard URL structures or unexpected QR codes placed over physical signs.',
    ],
    mitigationChecklist: [
      'Inspect URLs in PhishGuard before trusting unfamiliar links.',
      'Use phishing-resistant MFA (security keys or passkeys) where supported.',
      'Confirm urgent requests via a trusted independent channel.',
    ],
  },
  {
    id: 'guide-malware',
    category: 'Malware awareness',
    summary:
      'Unwanted or harmful software including trojans, info-stealers, spyware, and malicious browser extensions.',
    howItWorks: [
      'Often distributed via pirated software, fake browser update prompts, or disguised email attachments.',
      'Info-stealers target saved browser passwords, session cookies, and cryptocurrency wallets.',
    ],
    defensiveIndicators: [
      'Double file extensions such as .pdf.exe or unexpected script files (.ps1, .vbs, .bat).',
      'Software downloads claiming you must disable antivirus protection before installation.',
    ],
    mitigationChecklist: [
      'Download software only from official vendor repositories and verify SHA-256 checksums.',
      'Keep OS updates and built-in endpoint protection enabled.',
    ],
  },
  {
    id: 'guide-ransomware',
    category: 'Ransomware awareness',
    summary:
      'Extortion malware that encrypts files or exfiltrates sensitive data and demands payment for decryption or non-disclosure.',
    howItWorks: [
      'Commonly enters through phishing attachments, exposed remote desktop services, or unpatched VPN/edge vulnerabilities.',
      'Attempts to delete local shadow copies and encrypt connected network shares.',
    ],
    defensiveIndicators: [
      'Unexplained encrypted file extensions, ransom text files, or sudden mass file modifications.',
      'Disabled endpoint protection or unfamiliar remote-access tools running in the background.',
    ],
    mitigationChecklist: [
      'Maintain offline or immutable backups following the 3-2-1 backup strategy.',
      'Patch internet-facing services promptly and enforce MFA on all remote access.',
    ],
  },
  {
    id: 'guide-social-eng',
    category: 'Social engineering',
    summary:
      'Psychological manipulation—including pretexting, vishing (voice phishing), and MFA fatigue—to bypass technical controls.',
    howItWorks: [
      'Exploits human helpfulness, fear of authority, curiosity, or deadline stress.',
      'Targets helpdesks, students, and finance staff to trigger unauthorized resets or transfers.',
    ],
    defensiveIndicators: [
      'Callers refusing standard identity verification due to "executive urgency".',
      'Requests for one-time passcodes, recovery links, or gift-card purchases.',
    ],
    mitigationChecklist: [
      'Never share MFA codes or backup recovery codes with anyone—including supposed IT support.',
      'Follow strict out-of-band callback policies for sensitive account or financial changes.',
    ],
  },
  {
    id: 'guide-data-breach',
    category: 'Data breach awareness',
    summary:
      'Unauthorized access or public exposure of confidential records such as passwords, academic records, or personal PII.',
    howItWorks: [
      'Stems from credential reuse, misconfigured cloud storage permissions, SQL injection, or third-party vendor compromises.',
      'Leaked credential lists fuel automated credential stuffing attacks for years.',
    ],
    defensiveIndicators: [
      'Unexpected password-reset emails or unrecognized login alerts across services.',
      'Publicly accessible storage folders or unencrypted sensitive exports.',
    ],
    mitigationChecklist: [
      'Use unique passwords everywhere so one service breach never cascades.',
      'Audit cloud access permissions and enable login alerts on primary accounts.',
    ],
  },
  {
    id: 'guide-indicators',
    category: 'Common security indicators',
    summary:
      'Observable technical artifacts (IoCs and hygiene signals) used by defenders to evaluate suspicious activity.',
    howItWorks: [
      'Indicators include suspicious URLs, file SHA-256 hashes, anomalous email headers, and missing HTTP security headers.',
      'Single indicators provide context rather than absolute proof; defenders correlate multiple signals.',
    ],
    defensiveIndicators: [
      'SHA-256 file hashes for exact binary identification.',
      'Missing HSTS, CSP, or X-Content-Type-Options on public web applications.',
      'Authentication header failures (SPF/DKIM/DMARC) paired with Reply-To mismatches.',
    ],
    mitigationChecklist: [
      'Document indicators systematically in CyberShield 360 Reports Center.',
      'Combine automated inspection tools with human verification.',
    ],
  },
];
