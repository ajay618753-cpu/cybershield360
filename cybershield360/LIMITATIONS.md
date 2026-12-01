# CyberShield 360 — Scope & Honest Limitations

CyberShield 360 is built to provide transparent, accurate cybersecurity education and defensive inspection utilities. Users and evaluators should understand the following technical boundaries:

1. **PhishGuard (Heuristic URL Inspection)**
   - Evaluates lexical and structural URL patterns deterministically.
   - Does **not** open target websites, execute page JavaScript, inspect SSL certificates of live pages, or query paid threat-intelligence blocklists.
   - A `Low Risk` result means no heuristic indicators were triggered; it **never guarantees** a website is safe.

2. **TruthLens (Image Properties & EXIF)**
   - Inspects dimensions, binary headers, transparency pixels, and embedded EXIF metadata locally.
   - Does **not** claim definitive deepfake or AI-generated image detection (no validated forensic ML model is bundled).
   - Absence of EXIF metadata is standard on social media and messaging platforms and does not prove manipulation.

3. **File Intelligence (SHA-256 & Signatures)**
   - Computes SHA-256 checksums and inspects initial magic bytes locally.
   - Generating a hash does **not** constitute antivirus scanning or malware detection.

4. **Email Security Analyzer**
   - Parses pasted RFC-5322 headers locally without connecting to mailboxes.
   - When `Authentication-Results` or `Received-SPF` headers are absent, CyberShield 360 reports SPF/DKIM/DMARC as unavailable rather than guessing.

5. **Security Headers & IP Lookup**
   - Security Headers inspection may fail if a target website blocks automated `HEAD`/`GET` requests via a Web Application Firewall (WAF) or times out.
   - IP Lookup relies on public GeoIP/ASN registries (`ipwho.is`) for routable public IPs; geolocation is approximate and never identifies an exact physical street address or individual.

6. **Personal Security Checkup & Learning Academy**
   - The Security Checkup is a user-driven self-assessment and does **not** scan or modify the user's operating system or accounts.
   - Learning Academy certificates are platform-issued educational completion records, not official or accredited industry certifications.

7. **Local-Only Persistence**
   - Workspace data lives in browser `localStorage` and `IndexedDB`. It is not synchronized across devices or stored in an external user database.
