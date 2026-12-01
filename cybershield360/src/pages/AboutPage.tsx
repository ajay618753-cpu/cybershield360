import { Cpu, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';

export function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="About CyberShield 360"
        subtitle="Unified Cybersecurity Intelligence & Awareness Platform — Architecture, Capabilities, Privacy, and Honest Scope."
        badge="v1.0.0"
      />

      <div className="cs-card space-y-4 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Product Vision & Purpose
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built for students, educators, everyday internet users, and small organizations
            </p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          CyberShield 360 unifies practical defensive inspection utilities with structured
          cybersecurity awareness and incident-response education inside one clean SaaS interface.
          Rather than relying on opaque black-box claims or simulated telemetry, every tool explains
          how its findings were produced and transparently states its technical boundaries.
        </p>
      </div>

      {/* Three Original Engines */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="cs-card p-5">
          <Sparkles className="h-5 w-5 text-blue-500" />
          <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            1. PhishGuard Engine
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Deterministic URL structural & lexical inspection checking protocol encryption, raw IP
            hosts, punycode, URL shorteners, misleading @ syntax, non-standard ports, and suspicious
            hostname/path indicators—without ever opening submitted URLs.
          </p>
        </div>

        <div className="cs-card p-5">
          <Cpu className="h-5 w-5 text-cyan-500" />
          <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            2. TruthLens Engine
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Browser-local inspection of JPEG, PNG, and WEBP dimensions, binary magic headers, alpha
            transparency pixels, and embedded EXIF tags using pure client-side processing.
          </p>
        </div>

        <div className="cs-card p-5">
          <Swords className="h-5 w-5 text-emerald-500" />
          <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            3. CyberRange Simulator
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Interactive Beginner, Intermediate, and Advanced defensive training across phishing,
            passwords, networks, malware, social engineering, account security, and incident
            response.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="cs-card space-y-3 p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Additional Tools & Learning Ecosystem
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>• <strong>QR Shield:</strong> Local QR image & camera decoding paired with PhishGuard URL checks.</li>
            <li>• <strong>Password Checker:</strong> Zero-storage transient local entropy and pattern checks.</li>
            <li>• <strong>Email Security:</strong> RFC-5322 header parser for From/Reply-To/Return-Path & SPF/DKIM/DMARC.</li>
            <li>• <strong>File Intelligence:</strong> Browser-native Web Crypto SHA-256 hashing & magic-byte inspection.</li>
            <li>• <strong>Security Headers & IP Lookup:</strong> Vercel serverless functions with SSRF safeguards.</li>
            <li>• <strong>Security Checkup, Incident Lab, Learning Academy, Security Advisor, Threat Center, Reports Center (PDF/JSON).</strong></li>
          </ul>
        </div>

        <div className="cs-card space-y-3 p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Lock className="h-4 w-4 text-emerald-500" />
            Technical Architecture & Privacy Approach
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>• <strong>Frontend:</strong> React, TypeScript, Vite, Tailwind CSS, Recharts, jsPDF, jsQR, exifr.</li>
            <li>• <strong>Local Persistence:</strong> Preferences and training progress in localStorage; structured reports and activity logs in IndexedDB.</li>
            <li>• <strong>Serverless API:</strong> Stateless Node/TypeScript Vercel functions for CORS-restricted HTTP header checks, public IP lookup, and CISA KEV feed fetching.</li>
            <li>• <strong>Privacy First:</strong> Passwords are never saved or logged; images and files are hashed/inspected locally in memory.</li>
          </ul>
        </div>
      </div>

      <NoticeBanner variant="warning" title="Important Platform Limitations">
        CyberShield 360 is an educational and defensive analysis platform. It never claims
        guaranteed threat detection, complete device protection, or accredited industry
        certification. PhishGuard uses heuristic rules (not live browser sandboxing), File
        Intelligence hashes files without performing antivirus malware scanning, TruthLens does not
        claim definitive deepfake detection, and Learning Academy certificates are platform-issued
        educational completions only.
      </NoticeBanner>
    </div>
  );
}
