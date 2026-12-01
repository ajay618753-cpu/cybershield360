export interface IncidentDecisionOption {
  id: string;
  label: string;
  isOptimal: boolean;
  points: number;
  consequence: string;
  guidance: string;
}

export interface IncidentStep {
  id: string;
  situation: string;
  evidenceTitle: string;
  evidenceContent: string;
  options: IncidentDecisionOption[];
}

export interface IncidentScenario {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Advanced';
  category: string;
  xpReward: number;
  badge?: string;
  overview: string;
  steps: IncidentStep[];
  playbookTakeaways: string[];
}

export const INCIDENT_SCENARIOS: IncidentScenario[] = [
  {
    id: 'inc-suspicious-email',
    title: 'Suspicious Employee Finance Email',
    difficulty: 'Beginner',
    category: 'Suspicious employee email',
    xpReward: 120,
    badge: 'Email Triage Responder',
    overview:
      'A staff member forwards an email appearing to come from the Finance Director requesting an urgent vendor bank-account change.',
    steps: [
      {
        id: 'step-1',
        situation: 'You inspect the forwarded email headers and body before taking action.',
        evidenceTitle: 'Fictional Email Header Snippet',
        evidenceContent:
          'From: "Finance Director" <director@org-mail.example>\nReply-To: settlement-desk@external-vendor-pay.test\nAuthentication-Results: spf=softfail; dmarc=fail',
        options: [
          {
            id: 'opt-a',
            label: 'Quarantine/report the email, warn finance staff, and verify with the Finance Director via phone',
            isOptimal: true,
            points: 50,
            consequence: 'Fraudulent transfer prevented. Staff alerted before any payment was initiated.',
            guidance: 'Out-of-band voice verification stops Business Email Compromise (BEC).',
          },
          {
            id: 'opt-b',
            label: 'Reply to the email asking the sender to confirm the bank details',
            isOptimal: false,
            points: 10,
            consequence: 'Your reply goes straight to the Reply-To attacker mailbox, confirming active engagement.',
            guidance: 'Never verify a suspected spoofed email by replying to it.',
          },
        ],
      },
      {
        id: 'step-2',
        situation: 'Another employee mentions they clicked a link in the same email but closed the tab before typing their password.',
        evidenceTitle: 'User Activity Report',
        evidenceContent: 'User opened URL in browser, closed tab after 4 seconds, no credentials typed, no files downloaded.',
        options: [
          {
            id: 'opt-c',
            label: 'Document the event, check browser download history, and recommend a precautionary session check',
            isOptimal: true,
            points: 50,
            consequence: 'Clean closure documented and organization mail filter updated to block the sender domain.',
            guidance: 'Verify whether downloads or sign-ins occurred and block the indicator across mail gateways.',
          },
          {
            id: 'opt-d',
            label: 'Wipe the entire company network immediately',
            isOptimal: false,
            points: 15,
            consequence: 'Disproportionate disruption without evidence of endpoint compromise.',
            guidance: 'Proportional triage matches containment scope to actual evidence.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'Always verify payment or bank changes out-of-band.',
      'Check Reply-To mismatches and SPF/DMARC failures.',
      'Confirm whether credentials were submitted or files downloaded before escalating.',
    ],
  },
  {
    id: 'inc-unexpected-login',
    title: 'Unexpected Login Notification at 03:15 UTC',
    difficulty: 'Beginner',
    category: 'Unexpected login notification',
    xpReward: 120,
    overview:
      'A student club administrator receives a security alert about an unfamiliar sign-in from another country while they were asleep.',
    steps: [
      {
        id: 'step-1',
        situation: 'The alert email shows a successful password check blocked only by an unapproved MFA prompt.',
        evidenceTitle: 'Fictional Identity Log',
        evidenceContent: 'Event: Login Challenge\nTimestamp: 03:15 UTC\nDevice: Unknown Linux Browser\nStatus: Password valid, MFA pending',
        options: [
          {
            id: 'opt-a',
            label: 'Navigate directly to account security settings, deny/revoke active sessions, and change the password immediately',
            isOptimal: true,
            points: 100,
            consequence: 'Unauthorized access blocked and leaked password invalidated across sessions.',
            guidance: 'If a login reached the MFA prompt, assume the password itself is compromised and rotate it.',
          },
          {
            id: 'opt-b',
            label: 'Ignore it since MFA stopped the login',
            isOptimal: false,
            points: 20,
            consequence: 'The attacker still holds your valid password and may try MFA fatigue or another service.',
            guidance: 'MFA blocking an attempt means your password already leaked and must be changed.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'A blocked MFA challenge still signals password compromise.',
      'Revoke active sessions and check if the same password was reused elsewhere.',
    ],
  },
  {
    id: 'inc-suspicious-file',
    title: 'Suspicious File Discovery in Shared Drive',
    difficulty: 'Beginner',
    category: 'Suspicious file discovery',
    xpReward: 130,
    overview:
      'An instructor spots an unexpected file named "Grades_Final_Update.pdf.exe" inside a shared lab folder.',
    steps: [
      {
        id: 'step-1',
        situation: 'You need to inspect properties of the file safely without triggering code execution.',
        evidenceTitle: 'Shared Folder Listing',
        evidenceContent: 'Name: Grades_Final_Update.pdf.exe\nSize: 482 KB\nUploader: lab-guest-02',
        options: [
          {
            id: 'opt-a',
            label: 'Do not execute it; quarantine/remove public share access, compute its SHA-256 hash safely, and audit uploader account',
            isOptimal: true,
            points: 100,
            consequence: 'File isolated before other users downloaded it; uploader account secured.',
            guidance: 'Hashing and isolating without execution lets IT check reputation and scope exposure.',
          },
          {
            id: 'opt-b',
            label: 'Double-click the file inside a shared lab computer to see what PDF opens',
            isOptimal: false,
            points: 0,
            consequence: 'Executing an untrusted .exe compromises the lab workstation.',
            guidance: 'Never run unknown double-extension executables on production or shared machines.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'Never execute suspicious files to test them.',
      'Compute cryptographic hashes (SHA-256) and restrict shared folder permissions immediately.',
    ],
  },
  {
    id: 'inc-data-exposure',
    title: 'Possible Public Data Exposure in Cloud Bucket',
    difficulty: 'Advanced',
    category: 'Possible data exposure',
    xpReward: 180,
    badge: 'Containment Specialist',
    overview:
      'During a routine review, a developer discovers that a cloud storage folder containing student CSV exports had public read permissions enabled for 48 hours.',
    steps: [
      {
        id: 'step-1',
        situation: 'First priority upon confirming unintended public access:',
        evidenceTitle: 'Storage Access Policy Audit',
        evidenceContent: 'Folder: /exports/2026-roster/\nACL: PublicRead (Anonymous)\nContents: names, institutional emails, IDs',
        options: [
          {
            id: 'opt-a',
            label: 'Immediately restrict ACL to private, preserve access logs for the 48-hour window, and notify the privacy/security lead',
            isOptimal: true,
            points: 50,
            consequence: 'Exposure window closed while access logs remain intact to determine whether external downloads occurred.',
            guidance: 'Contain exposure first, preserve audit logs, and escalate for breach assessment.',
          },
          {
            id: 'opt-b',
            label: 'Delete the storage bucket and all logs so nobody notices',
            isOptimal: false,
            points: 0,
            consequence: 'Destroying logs prevents impact assessment and violates responsible incident governance.',
            guidance: 'Never destroy audit evidence; transparency and log review guide notification duties.',
          },
        ],
      },
      {
        id: 'step-2',
        situation: 'Access logs show two external IP addresses downloaded the CSV before remediation.',
        evidenceTitle: 'Access Log Summary',
        evidenceContent: 'GET /exports/2026-roster/students.csv -> 200 OK (2 external requests)',
        options: [
          {
            id: 'opt-c',
            label: 'Document exact exposed fields, inform institutional leadership/legal for required stakeholder notification, and review CI/CD policy guardrails',
            isOptimal: true,
            points: 50,
            consequence: 'Affected individuals notified accurately and automated public-ACL guardrails implemented.',
            guidance: 'Honest impact scoping + preventive guardrails prevent repeat misconfigurations.',
          },
          {
            id: 'opt-d',
            label: 'Assume the external requests were harmless bots and skip documenting',
            isOptimal: false,
            points: 10,
            consequence: 'Unreported exposure leaves affected users uninformed and risks compliance failures.',
            guidance: 'Confirmed external downloads of personal data require documented assessment and leadership review.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'Close public permissions immediately while preserving access logs.',
      'Scope affected fields accurately and implement automated configuration checks.',
    ],
  },
  {
    id: 'inc-website-warning',
    title: 'Website Security Warning & Missing Headers Audit',
    difficulty: 'Advanced',
    category: 'Website security warning',
    xpReward: 160,
    overview:
      'Users report browser warnings when visiting a department portal, and a header check shows missing HSTS, missing CSP, and mixed HTTP form actions.',
    steps: [
      {
        id: 'step-1',
        situation: 'An external portal form submits credentials over HTTP and lacks security headers.',
        evidenceTitle: 'Diagnostic Snapshot',
        evidenceContent: 'TLS Certificate: Expired 2 days ago\nStrict-Transport-Security: Missing\nContent-Security-Policy: Missing',
        options: [
          {
            id: 'opt-a',
            label: 'Take the form offline or put maintenance notice up, renew TLS cert, enforce HTTPS redirects + HSTS, and deploy CSP',
            isOptimal: true,
            points: 100,
            consequence: 'Transport security restored and browser warnings resolved safely without teaching users to bypass warnings.',
            guidance: 'Fix expired certificates and enforce HTTPS/HSTS/CSP rather than instructing users to click past warnings.',
          },
          {
            id: 'opt-b',
            label: 'Email students instructions on how to click "Proceed anyway" past the browser warning',
            isOptimal: false,
            points: 0,
            consequence: 'Training users to ignore TLS warnings normalizes dangerous behavior during real attacks.',
            guidance: 'Never train users to bypass certificate warnings.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'Never instruct users to bypass browser TLS warnings.',
      'Automate certificate renewal and deploy HSTS, CSP, X-Content-Type-Options, and X-Frame-Options.',
    ],
  },
  {
    id: 'inc-account-compromise',
    title: 'Full Account Compromise Awareness & Recovery',
    difficulty: 'Advanced',
    category: 'Account compromise awareness',
    xpReward: 180,
    badge: 'Recovery Commander',
    overview:
      'A user realizes they entered their password into a phishing page 15 minutes ago and now sees unfamiliar mail forwarding rules in their inbox.',
    steps: [
      {
        id: 'step-1',
        situation: 'Mail forwarding rules indicate the attacker already gained mailbox access.',
        evidenceTitle: 'Mailbox Audit Rule',
        evidenceContent: 'Rule: "Archive-Sync" -> Forward all incoming mail with "password|invoice" to external@mail.test',
        options: [
          {
            id: 'opt-a',
            label: 'From a clean device: sign out all sessions, change password, remove unauthorized forwarding rules/OAuth apps, and verify MFA devices',
            isOptimal: true,
            points: 100,
            consequence: 'Persistence mechanisms (forwarding rules, OAuth tokens, rogue MFA devices) eradicated cleanly.',
            guidance: 'Changing a password alone is insufficient if attackers added inbox forwarding rules or OAuth apps.',
          },
          {
            id: 'opt-b',
            label: 'Only change the password and leave existing sessions and mailbox rules untouched',
            isOptimal: false,
            points: 15,
            consequence: 'Existing forwarding rules continue leaking password-reset emails to the attacker.',
            guidance: 'Always inspect inbox rules, OAuth grants, and recovery settings during account recovery.',
          },
        ],
      },
    ],
    playbookTakeaways: [
      'Eradicate persistence: revoke sessions, delete unauthorized mail rules, and audit OAuth permissions.',
      'Check recovery email/phone and registered MFA devices for unauthorized additions.',
    ],
  },
];
