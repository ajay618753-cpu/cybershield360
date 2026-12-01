export interface AcademyLesson {
  title: string;
  content: string[];
  keyTakeaway: string;
}

export interface AcademyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyCourse {
  id: string;
  title: string;
  level: 'Foundation' | 'Intermediate' | 'Applied';
  durationMinutes: number;
  xpReward: number;
  summary: string;
  lessons: AcademyLesson[];
  quiz: AcademyQuizQuestion[];
}

export const ACADEMY_COURSES: AcademyCourse[] = [
  {
    id: 'course-intro-cyber',
    title: 'Introduction to Cybersecurity',
    level: 'Foundation',
    durationMinutes: 12,
    xpReward: 120,
    summary: 'Core security principles: CIA Triad (Confidentiality, Integrity, Availability), threat actors, and defense-in-depth.',
    lessons: [
      {
        title: 'The CIA Triad',
        content: [
          'Confidentiality ensures information is accessible only to authorized individuals (using encryption and access controls).',
          'Integrity ensures data remains accurate and unmodified in transit or at rest (verified using cryptographic hashes like SHA-256 and digital signatures).',
          'Availability ensures systems and data remain reliable when authorized users need them (protected via backups and redundancy).',
        ],
        keyTakeaway: 'Every security control protects Confidentiality, Integrity, Availability, or a combination of all three.',
      },
      {
        title: 'Defense in Depth & Least Privilege',
        content: [
          'Defense in depth layers independent protections—such as strong authentication, software patching, network filtering, and backups—so a single failure does not cause total compromise.',
          'Least privilege grants users and applications only the minimum permissions required for their tasks.',
        ],
        keyTakeaway: 'Layered defenses and minimal permissions drastically reduce the blast radius of mistakes or attacks.',
      },
    ],
    quiz: [
      {
        question: 'Which pillar of the CIA triad is verified when you compare a file SHA-256 hash against the publisher checksum?',
        options: ['Availability', 'Integrity', 'Latency', 'Virtualization'],
        correctIndex: 1,
        explanation: 'Cryptographic hashes verify that a file has not been altered or corrupted (Integrity).',
      },
      {
        question: 'What does the principle of least privilege recommend?',
        options: [
          'Giving every user administrator rights for convenience',
          'Granting only the minimum permissions needed to perform a role',
          'Sharing one password across a team',
          'Disabling software updates',
        ],
        correctIndex: 1,
        explanation: 'Least privilege limits damage if an account or process is compromised.',
      },
    ],
  },
  {
    id: 'course-network-security',
    title: 'Internet and Network Security',
    level: 'Foundation',
    durationMinutes: 15,
    xpReward: 130,
    summary: 'How DNS, HTTPS/TLS, HTTP security headers, and public/private IP ranges protect web communications.',
    lessons: [
      {
        title: 'HTTPS, TLS, and HTTP Security Headers',
        content: [
          'HTTPS wraps HTTP inside TLS encryption so passwords and session cookies cannot be read or altered on untrusted networks.',
          'Server response headers like Strict-Transport-Security (HSTS), Content-Security-Policy (CSP), and X-Frame-Options harden browsers against downgrade, injection, and clickjacking risks.',
        ],
        keyTakeaway: 'Transport encryption and browser security headers work together to protect web sessions.',
      },
      {
        title: 'IP Addressing & DNS Basics',
        content: [
          'Public IP addresses are routable across the internet, whereas private RFC1918 ranges (such as 10.0.0.0/8 and 192.168.0.0/16) operate inside local networks.',
          'IP geolocation only provides approximate ISP or regional routing data—never a guaranteed street address.',
        ],
        keyTakeaway: 'Understanding domains, registrable roots, and IP boundaries helps spot suspicious links and infrastructure.',
      },
    ],
    quiz: [
      {
        question: 'Which HTTP header instructs browsers to communicate with a domain exclusively over HTTPS?',
        options: ['X-Powered-By', 'Strict-Transport-Security', 'Accept-Language', 'Content-Length'],
        correctIndex: 1,
        explanation: 'HSTS (Strict-Transport-Security) enforces HTTPS connections and helps prevent protocol downgrade.',
      },
      {
        question: 'Which IPv4 address belongs to a private non-routable RFC1918 network?',
        options: ['8.8.8.8', '1.1.1.1', '192.168.1.25', '93.184.216.34'],
        correctIndex: 2,
        explanation: '192.168.0.0/16 is reserved for private local networks.',
      },
    ],
  },
  {
    id: 'course-phishing',
    title: 'Phishing and Social Engineering',
    level: 'Foundation',
    durationMinutes: 15,
    xpReward: 140,
    summary: 'Spot deceptive URLs, QR phishing ("quishing"), spoofed email headers, and psychological manipulation.',
    lessons: [
      {
        title: 'Anatomy of a Deceptive URL & QR Code',
        content: [
          'Attackers use lookalike characters (homoglyphs/punycode), misleading subdomains (login.brand.evil.test), URL shorteners, and QR codes to mask destinations.',
          'Inspect the registrable domain immediately before the first single "/" in any URL.',
        ],
        keyTakeaway: 'Always inspect the true registrable domain before opening or trusting a link or QR payload.',
      },
      {
        title: 'Email Authentication (SPF, DKIM, DMARC)',
        content: [
          'SPF lists authorized sending IP servers for a domain; DKIM cryptographically signs the message; DMARC enforces alignment between the visible From domain and SPF/DKIM.',
          'Mismatched From vs Reply-To addresses are a major red flag in phishing and BEC scams.',
        ],
        keyTakeaway: 'Combining URL inspection with header awareness dramatically reduces phishing risk.',
      },
    ],
    quiz: [
      {
        question: 'In "https://account.paypal.security-check.example.com/login", which domain actually owns the site?',
        options: ['paypal.com', 'account.paypal', 'example.com', 'security-check'],
        correctIndex: 2,
        explanation: 'The registrable base domain is the rightmost domain before the path: example.com.',
      },
      {
        question: 'What does DMARC check in addition to SPF or DKIM?',
        options: [
          'Whether the attachment is a PDF',
          'Alignment between the visible From domain and authenticated SPF/DKIM domains',
          'The sender street address',
          'Your computer RAM usage',
        ],
        correctIndex: 1,
        explanation: 'DMARC verifies domain alignment and specifies how receivers handle unaligned mail.',
      },
    ],
  },
  {
    id: 'course-passwords',
    title: 'Password and Authentication Security',
    level: 'Foundation',
    durationMinutes: 12,
    xpReward: 120,
    summary: 'Build resilient passphrases, avoid credential reuse, and adopt strong Multi-Factor Authentication.',
    lessons: [
      {
        title: 'Length Beats Complexity Tricks',
        content: [
          'Replacing "a" with "@" in a short dictionary word ("p@ssword") is trivial for modern cracking tools to guess.',
          'Long unique passphrases (14–20+ characters) managed in a password manager provide far higher resistance.',
        ],
        keyTakeaway: 'Uniqueness + length + MFA outperform clever symbol substitutions on short words.',
      },
    ],
    quiz: [
      {
        question: 'Which practice provides the best protection against credential stuffing breaches?',
        options: [
          'Using the same 12-character password everywhere',
          'Using a unique password per account plus MFA',
          'Changing your password to include the current year',
          'Using your username inside the password',
        ],
        correctIndex: 1,
        explanation: 'Unique passwords prevent one site breach from unlocking your other accounts.',
      },
    ],
  },
  {
    id: 'course-malware',
    title: 'Malware Awareness',
    level: 'Intermediate',
    durationMinutes: 14,
    xpReward: 140,
    summary: 'Understand ransomware, trojans, macro scripts, double-extension traps, and safe file handling.',
    lessons: [
      {
        title: 'Common Delivery Vectors & Safe Handling',
        content: [
          'Malware frequently arrives disguised as urgent invoices, cracked software, or double-extension attachments (.pdf.exe).',
          'Computing a SHA-256 hash lets you verify a legitimate download against a vendor checksum, though hashing alone does not scan for malware.',
        ],
        keyTakeaway: 'Never execute unverified downloads or enable macros from untrusted sources.',
      },
    ],
    quiz: [
      {
        question: 'Does computing a file SHA-256 hash in your browser prove the file is malware-free?',
        options: [
          'Yes, SHA-256 removes viruses',
          'No, SHA-256 only creates a unique fingerprint for integrity or checksum verification',
          'Yes, if the hash starts with a zero',
          'Only on PNG images',
        ],
        correctIndex: 1,
        explanation: 'A cryptographic hash identifies exact file bytes; it does not perform behavioral or signature malware scanning.',
      },
    ],
  },
  {
    id: 'course-privacy',
    title: 'Digital Privacy',
    level: 'Intermediate',
    durationMinutes: 12,
    xpReward: 130,
    summary: 'Manage EXIF metadata exposure, OAuth app permissions, browser privacy hygiene, and data minimization.',
    lessons: [
      {
        title: 'Hidden Metadata & OAuth Scope Hygiene',
        content: [
          'Photos taken on smartphones can store device model, timestamps, and GPS coordinates inside EXIF tags.',
          'Regularly auditing connected third-party apps prevents abandoned integrations from retaining long-term mailbox or drive access.',
        ],
        keyTakeaway: 'Minimize unnecessary personal metadata and app permissions you share online.',
      },
    ],
    quiz: [
      {
        question: 'If an image downloaded from a chat app has no EXIF metadata, what does that prove?',
        options: [
          'It is guaranteed to be an AI deepfake',
          'Nothing definitive—many platforms strip EXIF metadata automatically for privacy and file size',
          'The camera was broken',
          'It must be encrypted',
        ],
        correctIndex: 1,
        explanation: 'Metadata stripping is standard across social and messaging platforms and does not prove tampering.',
      },
    ],
  },
  {
    id: 'course-cyber-laws',
    title: 'Cyber Laws Awareness',
    level: 'Applied',
    durationMinutes: 14,
    xpReward: 140,
    summary: 'Ethical boundaries, authorized testing, data protection principles, and responsible vulnerability disclosure.',
    lessons: [
      {
        title: 'Authorization & Responsible Disclosure',
        content: [
          'Analyzing systems or networks you do not own or lack explicit written authorization to test can violate computer misuse laws.',
          'Educational cybersecurity platforms focus strictly on defensive inspection, user consent, and responsible reporting through official channels.',
        ],
        keyTakeaway: 'Always operate strictly within authorized scope and respect privacy and data-protection obligations.',
      },
    ],
    quiz: [
      {
        question: 'What is required before performing active security testing against any external organization system?',
        options: [
          'Nothing, if you are a student',
          'Explicit prior authorization or a clearly scoped bug bounty / permission policy',
          'Only using a VPN',
          'Waiting until midnight',
        ],
        correctIndex: 1,
        explanation: 'Explicit authorization distinguishes legitimate security testing from unauthorized access.',
      },
    ],
  },
  {
    id: 'course-incident-response',
    title: 'Incident Response Fundamentals',
    level: 'Applied',
    durationMinutes: 16,
    xpReward: 160,
    summary: 'Structured lifecycle: Preparation, Identification, Containment, Eradication, Recovery, and Lessons Learned.',
    lessons: [
      {
        title: 'The Incident Response Lifecycle',
        content: [
          'Preparation ensures backups, contact lists, and MFA exist before trouble hits.',
          'Identification and Containment stop active spread (e.g., isolating an infected endpoint or revoking compromised tokens) while preserving logs.',
          'Eradication, Recovery, and Lessons Learned remove persistence mechanisms and close root causes.',
        ],
        keyTakeaway: 'Calm, structured containment and evidence preservation prevent panic mistakes during incidents.',
      },
    ],
    quiz: [
      {
        question: 'Why should you preserve logs when containing a suspected cloud data exposure?',
        options: [
          'Logs help determine what was accessed, by whom, and whether notification is required',
          'Logs automatically delete leaked files from external computers',
          'Logs reduce storage bills',
          'Logs are only needed for graphics cards',
        ],
        correctIndex: 0,
        explanation: 'Audit logs provide factual evidence for impact assessment, recovery, and reporting.',
      },
    ],
  },
];
