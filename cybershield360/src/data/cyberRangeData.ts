export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type TrainingCategory =
  | 'Phishing awareness'
  | 'Password security'
  | 'Network security awareness'
  | 'Malware awareness'
  | 'Social engineering awareness'
  | 'Account security'
  | 'Incident response';

export interface CyberRangeQuestion {
  id: string;
  prompt: string;
  evidenceSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CyberRangeScenario {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  category: TrainingCategory;
  xpReward: number;
  badge?: string;
  briefing: string;
  questions: CyberRangeQuestion[];
}

export const CYBERRANGE_SCENARIOS: CyberRangeScenario[] = [
  {
    id: 'cr-phishing-payroll',
    title: 'Urgent Payroll Update Request',
    difficulty: 'Beginner',
    category: 'Phishing awareness',
    xpReward: 100,
    badge: 'Phishing Spotter',
    briefing:
      'An employee receives an email claiming their direct-deposit details will expire in 2 hours unless they sign in via a link.',
    questions: [
      {
        id: 'q1',
        prompt: 'Which detail in the email header and link is the strongest warning sign?',
        evidenceSnippet:
          'From: HR Payroll <payroll@company-portal-verify.example>\nLink: http://192.0.2.44/hr/login',
        options: [
          'The email uses polite formatting',
          'An external lookalike domain plus an unencrypted raw IP login link',
          'It was sent on a weekday morning',
          'It includes an HR signature block',
        ],
        correctIndex: 1,
        explanation:
          'Combining urgency with a lookalike domain and an unencrypted raw IP URL is a classic credential-harvesting phishing pattern.',
      },
      {
        id: 'q2',
        prompt: 'What is the safest defensive next step?',
        options: [
          'Click the link in incognito mode to check it',
          'Reply to the email asking if it is real',
          'Open your saved HR bookmark or contact HR via an official internal directory',
          'Forward the link to coworkers to warn them by having them test it',
        ],
        correctIndex: 2,
        explanation:
          'Always verify urgent account changes out-of-band using known-good bookmarks or verified internal channels.',
      },
    ],
  },
  {
    id: 'cr-password-reuse',
    title: 'Credential Stuffing After a Forum Breach',
    difficulty: 'Beginner',
    category: 'Password security',
    xpReward: 100,
    badge: 'Credential Guardian',
    briefing:
      'A student learns that an old gaming forum they joined three years ago suffered a data breach. They used the same password there as on their university email.',
    questions: [
      {
        id: 'q1',
        prompt: 'Why does a breach on an unrelated forum threaten their university email?',
        options: [
          'Attackers use automated credential stuffing to test leaked email/password pairs across major services',
          'The forum shares databases directly with universities',
          'Passwords expire faster after breaches',
          'Email providers automatically lock all accounts on the internet',
        ],
        correctIndex: 0,
        explanation:
          'Credential stuffing reuses leaked username/password combinations across banking, email, and cloud portals.',
      },
      {
        id: 'q2',
        prompt: 'Which combination provides the strongest protection going forward?',
        options: [
          'Changing one digit at the end of the old password',
          'Using a unique 16+ character passphrase per account stored in a password manager plus phishing-resistant MFA',
          'Writing the same strong password on a sticky note',
          'Disabling login notifications',
        ],
        correctIndex: 1,
        explanation:
          'Unique passwords eliminate cross-site credential reuse, and MFA blocks unauthorized sign-ins even if a password leaks.',
      },
    ],
  },
  {
    id: 'cr-network-public-wifi',
    title: 'Campus & Coffee Shop Wi-Fi Hygiene',
    difficulty: 'Intermediate',
    category: 'Network security awareness',
    xpReward: 140,
    badge: 'Network Defender',
    briefing:
      'While studying at a public cafe, you notice two open Wi-Fi networks: "CafeGuest_Free" and "Cafe_Free_5G_Fast". When browsing a site, your browser displays an invalid certificate warning.',
    questions: [
      {
        id: 'q1',
        prompt: 'What does an unexpected HTTPS certificate warning on public Wi-Fi potentially indicate?',
        options: [
          'Your battery is low',
          'A captive portal or an interception/spoofing attempt (such as an evil-twin hotspot)',
          'The website upgraded to faster fiber',
          'Your browser cache needs larger disk space',
        ],
        correctIndex: 1,
        explanation:
          'Unexpected TLS/SSL certificate mismatches on public networks can indicate captive portals or active traffic interception.',
      },
      {
        id: 'q2',
        prompt: 'How should you respond to a certificate warning when accessing sensitive accounts on public Wi-Fi?',
        options: [
          'Click "Proceed anyway (unsafe)" to save time',
          'Stop accessing sensitive portals, disconnect, or use a trusted cellular hotspot / VPN and verify HTTPS',
          'Switch from HTTPS to HTTP',
          'Disable browser certificate checks in settings',
        ],
        correctIndex: 1,
        explanation:
          'Never bypass TLS certificate errors for sensitive logins; switch to a trusted network connection.',
      },
    ],
  },
  {
    id: 'cr-malware-double-ext',
    title: 'Suspicious Invoice Attachment Triage',
    difficulty: 'Intermediate',
    category: 'Malware awareness',
    xpReward: 140,
    badge: 'Malware Analyst',
    briefing:
      'A small business bookkeeper receives an unsolicited archive containing a file named "Invoice_2026_09.pdf.exe" and a Word document prompting to "Enable Macros to view encrypted invoice".',
    questions: [
      {
        id: 'q1',
        prompt: 'Why is "Invoice_2026_09.pdf.exe" dangerous on systems with hidden file extensions?',
        options: [
          'It compresses the PDF automatically',
          'The user may only see "Invoice_2026_09.pdf" and unknowingly execute a Windows binary (.exe)',
          'PDF readers require .exe wrappers',
          'It reduces file size by 90%',
        ],
        correctIndex: 1,
        explanation:
          'Double-extension tricks exploit default OS settings that hide known extensions like .exe.',
      },
      {
        id: 'q2',
        prompt: 'Why do attackers ask recipients to click "Enable Content / Enable Macros" in Office documents?',
        options: [
          'Macros are required to render basic text',
          'Macros can execute embedded scripts that download or launch malicious payloads',
          'Macros speed up PDF printing',
          'It verifies the sender DMARC record',
        ],
        correctIndex: 1,
        explanation:
          'Untrusted macro-enabled documents remain a frequent initial-access vector; keep macros disabled for external files.',
      },
    ],
  },
  {
    id: 'cr-social-eng-helpdesk',
    title: 'Pretexting Call to the Support Desk',
    difficulty: 'Intermediate',
    category: 'Social engineering awareness',
    xpReward: 150,
    badge: 'Social Engineering Shield',
    briefing:
      'Someone calls a small organization helpdesk pretending to be a traveling executive who lost their phone and urgently needs MFA disabled on their account before a board meeting.',
    questions: [
      {
        id: 'q1',
        prompt: 'Which psychological levers is the caller using?',
        options: [
          'Authority and artificial urgency to bypass verification policies',
          'Technical encryption standards',
          'Scheduled maintenance notices',
          'Open-source licensing rules',
        ],
        correctIndex: 0,
        explanation:
          'Social engineers combine perceived authority ("executive") with time pressure ("board meeting") to discourage identity verification.',
      },
      {
        id: 'q2',
        prompt: 'What is the proper defensive control for MFA reset requests?',
        options: [
          'Reset MFA immediately so the executive is not delayed',
          'Ask for their birthday only',
          'Follow strict out-of-band identity verification (e.g., callback to registered number, video/manager approval) before any reset',
          'Email a temporary password to a personal Gmail address',
        ],
        correctIndex: 2,
        explanation:
          'Formal out-of-band verification protects accounts against helpdesk pretexting.',
      },
    ],
  },
  {
    id: 'cr-account-oauth',
    title: 'Suspicious OAuth App & MFA Prompt Fatigue',
    difficulty: 'Advanced',
    category: 'Account security',
    xpReward: 180,
    badge: 'Identity Strategist',
    briefing:
      'At 11:45 PM, you receive four consecutive push MFA approval notifications on your phone that you did not initiate, followed by an email asking you to grant a third-party app full read/write access to your cloud mailbox.',
    questions: [
      {
        id: 'q1',
        prompt: 'What does receiving unsolicited repeated MFA push prompts indicate?',
        options: [
          'Your password is likely compromised and an attacker is attempting to wear you down ("MFA fatigue")',
          'Your phone OS is updating automatically',
          'Your Wi-Fi router restarted',
          'Your password manager is syncing normally',
        ],
        correctIndex: 0,
        explanation:
          'Repeated unsolicited MFA prompts mean someone already possesses your password and is hoping you tap Approve by mistake.',
      },
      {
        id: 'q2',
        prompt: 'Which sequence of defensive actions is best?',
        options: [
          'Approve one prompt so the notifications stop',
          'Deny the prompts, immediately rotate your password, review active sessions/OAuth app permissions, and upgrade to number-matching or FIDO2 MFA',
          'Ignore the notifications and keep the same password',
          'Uninstall the authenticator app completely',
        ],
        correctIndex: 1,
        explanation:
          'Denying prompts, changing the compromised password, revoking active sessions/OAuth tokens, and moving to phishing-resistant MFA stops the intrusion.',
      },
    ],
  },
  {
    id: 'cr-incident-containment',
    title: 'Suspected Workstation Compromise Containment',
    difficulty: 'Advanced',
    category: 'Incident response',
    xpReward: 200,
    badge: 'First Responder',
    briefing:
      'A lab workstation begins displaying unexpected ransom notes on the desktop and heavy outbound network activity after a user ran an unverified download.',
    questions: [
      {
        id: 'q1',
        prompt: 'What is the most effective immediate containment step for the workstation?',
        options: [
          'Delete all logs and reboot immediately',
          'Disconnect the workstation from Wi-Fi/Ethernet without wiping volatile evidence, and alert the security lead',
          'Copy the suspicious file onto shared network drives to inspect it from other PCs',
          'Pay any demanded fee immediately without consulting leadership',
        ],
        correctIndex: 1,
        explanation:
          'Network isolation stops lateral spread while preserving forensic evidence for response teams.',
      },
      {
        id: 'q2',
        prompt: 'After containment, why should credentials used on that workstation be rotated from a clean device?',
        options: [
          'To improve monitor brightness',
          'Because cached tokens or keylogged passwords on the affected host may have been exposed',
          'To clear browser history',
          'Because network cables store passwords',
        ],
        correctIndex: 1,
        explanation:
          'Compromised endpoints often expose session cookies and credentials; always rotate credentials from a verified clean system.',
      },
    ],
  },
];
