# CyberShield 360 — Technical Architecture

## 1. High-Level Stack
- **UI & Routing**: React 18, TypeScript, Vite 5, Tailwind CSS 3, React Router v6 (`React.lazy` code-split pages), Lucide Icons, Recharts.
- **Local Client Engines**:
  - `src/engines/phishguard.ts`: Pure TypeScript deterministic lexical URL analyzer.
  - `src/engines/truthlens.ts`: Binary magic-byte header checker + HTML5 Canvas alpha sampler + `exifr` EXIF parser.
  - `src/engines/passwordChecker.ts`: Transient in-memory password evaluator (zero storage).
  - `src/engines/emailSecurity.ts`: RFC-5322 header parser.
  - `src/engines/fileIntelligence.ts`: Web Crypto `crypto.subtle.digest('SHA-256', ...)` + file signature detection.
  - `jsqr` in `src/pages/QrShieldPage.tsx`: Local image & MediaStream QR decoding.
  - `jspdf` in `src/services/pdfExport.ts`: Client-side PDF generation for analysis reports and Academy completion certificates.
- **Client Persistence (`src/services/storage.ts`)**:
  - `localStorage`: User profile, theme/notification preferences, Personal Security Checkup state, and CyberRange/Incident Lab/Academy XP & badges.
  - `IndexedDB` (`cybershield360_db`): Structured `reports` and `activities` object stores with automatic `localStorage` fallback when IndexedDB is unavailable.
- **Serverless API (`api/*.ts`)**:
  - Designed as stateless Vercel Node.js functions (no persistent background Node daemon required).
  - `api/_lib/network.ts`: Shared IPv4/IPv6 private/reserved range detection and DNS-based SSRF prevention.
  - `api/security-headers.ts`: Fetches target HTTP response headers server-side while blocking private/internal hosts.
  - `api/ip-lookup.ts`: Validates IPv4/IPv6, handles private/reserved ranges locally, and queries `ipwho.is` for public addresses.
  - `api/threat-feeds.ts`: Fetches and caches the official CISA Known Exploited Vulnerabilities JSON feed.

## 2. Security Controls
- **No `dangerouslySetInnerHTML` or unsafe HTML rendering** across any page or report parser.
- **SSRF Protection**: `assertPublicHostname()` resolves target hostnames before fetching and blocks loopback (`127.0.0.0/8`, `::1`), RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`, `fe80::/10`), and `.local`/`.internal` domains.
- **Zero Untrusted Execution**: Submitted URLs and decoded QR links are never fetched or opened automatically; uploaded files are hashed in memory and never executed.
- **Zero Password Persistence**: Passwords tested in Password Strength Checker stay strictly in transient component state.
- **Clean Error Handling**: Serverless functions catch upstream timeouts/network errors and return structured JSON errors without stack traces.
