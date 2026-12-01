# CyberShield 360

**Unified Cybersecurity Intelligence & Awareness Platform**

CyberShield 360 is an enterprise-inspired, local-first cybersecurity SaaS web application designed for students, everyday internet users, educators, and small organizations. It combines explainable threat-inspection utilities, interactive defensive training, incident-response simulations, personal security hygiene checkups, and professional PDF reporting.

---

## Core Engines & Platform Features

### Three Original Core Engines
1. **PhishGuard (`src/pages/PhishGuardPage.tsx`)**: Deterministic, explainable URL inspection (HTTP vs HTTPS, raw IP hostnames, punycode `xn--`, misleading `@`, URL shorteners, non-standard ports, suspicious subdomains, percent-encoding, and hostname/path risk patterns). Never automatically opens submitted URLs.
2. **TruthLens (`src/pages/TruthLensPage.tsx`)**: 100% browser-local inspection of JPEG, PNG, and WEBP dimensions, binary magic headers, alpha transparency, and embedded EXIF metadata using `exifr`. Never uploads images or makes false deepfake claims.
3. **CyberRange (`src/pages/CyberRangePage.tsx`)**: Interactive defensive training simulator across Beginner, Intermediate, and Advanced tiers covering 7 cybersecurity categories with XP progression and achievement badges.

### Security Tools & Utilities
- **QR Shield**: Upload QR images or scan via browser camera (`jsQR`) and evaluate embedded URLs with PhishGuard without opening them.
- **Password Strength Checker**: Local in-memory entropy, length, diversity, and common pattern checks with zero persistence, logging, or transmission.
- **Email Security Analyzer**: Parse pasted RFC-5322 email headers (`From`, `Reply-To`, `Return-Path`, `Received`, `SPF`, `DKIM`, `DMARC`) and surface inconsistencies honestly.
- **File Intelligence**: Compute browser-native SHA-256 hashes via Web Crypto API and inspect magic-byte signatures without executing files.
- **HTTP Security Headers Checker**: Serverless inspection (`/api/security-headers`) for CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, and X-Frame-Options with SSRF safeguards.
- **IP Information Lookup**: Serverless IPv4/IPv6 validation, private/reserved range classification, and public GeoIP/ASN lookup (`/api/ip-lookup`).

### Readiness, Education & Governance
- **Overview Dashboard**: Genuine telemetry computed from stored records, plus a clean onboarding state for new users.
- **Personal Security Checkup**: Interactive 8-topic safety checklist saved locally.
- **Incident Lab**: Multi-stage fictional defensive incident-response simulations.
- **Learning Academy**: 8 structured cybersecurity courses with quizzes and platform-issued educational completion PDF certificates.
- **Security Advisor**: Deterministic findings synthesizer linking workspace detections to remediation and academy lessons.
- **Threat Intelligence Center**: Clear separation between static educational guides and live CISA KEV advisories (`/api/threat-feeds`).
- **Reports Center & Activity History**: Searchable, filterable IndexedDB storage with PDF and JSON exports.
- **Competition Presentation Mode**: Guided demo tour and clearly badged `SAMPLE DEMO DATA` loader/reset controls.

---

## Installation & Local Development

### Prerequisites
- Node.js 20+ (tested on Node v26.13.1)
- npm 10+

### Setup
```bash
npm install
cp .env.example .env.local   # Optional: configure custom timeout or feed override
npm run dev
```

The Vite development server starts locally and includes a built-in middleware adapter for `/api/security-headers`, `/api/ip-lookup`, and `/api/threat-feeds` so serverless endpoints work during local development without extra setup.

### Scripts
- `npm run dev` — Start local development server with `/api/*` middleware
- `npm run lint` — TypeScript typechecking (`tsc --noEmit`)
- `npm test` — Run Vitest unit tests
- `npm run build` — Build production bundle (`tsc -b && vite build`)
- `npm run preview` — Preview production static bundle

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket (ensure `.env.local` and `node_modules/` are excluded via `.gitignore`).
2. Import the repository in **Vercel** (`vercel.json` is preconfigured for Vite + `/api/*.ts` serverless functions):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Node.js Version**: `20.x` or `22.x` (`package.json` specifies `>=20.0.0`)
3. Optional environment variables in Vercel Project Settings (see `.env.example`; no paid keys required):
   - `API_REQUEST_TIMEOUT_MS` (default `8000`, capped at `8500` ms to stay within Vercel's 10s serverless limit)
   - `CISA_KEV_FEED_URL` (default `https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json`)
4. Deploy. After deployment, verify:
   - Refreshing deep routes (e.g., `/phishguard`, `/truthlens`, `/reports`) loads the app cleanly without 404s.
   - `/api/ip-lookup?ip=192.168.1.1` returns JSON classification.
   - `/api/security-headers` blocks loopback/private targets (`400`) and inspects public sites (`200`).
   - `/api/threat-feeds` returns CISA KEV items (`200`).

---

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flows, storage model, and API security controls
- [LIMITATIONS.md](./LIMITATIONS.md) — Honest technical scope and constraints
