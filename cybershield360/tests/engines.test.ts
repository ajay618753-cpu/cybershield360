import { describe, expect, it } from 'vitest';
import { analyzeUrl } from '../src/engines/phishguard';
import { evaluatePasswordLocally } from '../src/engines/passwordChecker';
import { analyzeEmailHeaders } from '../src/engines/emailSecurity';
import { assessImageOrigin, extractPngTextChunks, validateImageFile } from '../src/engines/truthlens';
import { searchPlatform } from '../src/services/globalSearch';
import { SAMPLE_DEMO_ACTIVITIES, SAMPLE_DEMO_REPORTS } from '../src/data/demoData';

describe('PhishGuard Engine', () => {
  it('rejects empty and dangerous URI schemes', () => {
    expect(analyzeUrl('').ok).toBe(false);
    expect(analyzeUrl('javascript:alert(1)').ok).toBe(false);
    expect(analyzeUrl('data:text/html,<script>').ok).toBe(false);
  });

  it('normalizes URLs without explicit protocol and flags low risk for clean HTTPS URLs', () => {
    const clean = analyzeUrl('https://www.nist.gov/cyberframework');
    expect(clean.ok).toBe(true);
    if (clean.ok) {
      expect(clean.result.riskLevel).toBe('Low Risk');
      expect(clean.result.riskScore).toBeLessThan(20);
    }

    const noProto = analyzeUrl('example.org/docs');
    expect(noProto.ok).toBe(true);
    if (noProto.ok) {
      expect(noProto.result.normalizedUrl).toBe('http://example.org/docs');
    }
  });

  it('detects high-risk phishing indicators (IP host, @ symbol, punycode, lookalike, port)', () => {
    const res = analyzeUrl(
      'http://paypal.com@xn--micr0soft-80a.example.tk:8080/login/verify/update?redirect=https%3a%2f%2fevil.test'
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.riskLevel).toBe('High Risk');
      expect(res.result.riskScore).toBeGreaterThanOrEqual(50);
      const ids = res.result.indicators.map((i) => i.id);
      expect(ids).toContain('protocol-http');
      expect(ids).toContain('at-symbol');
      expect(ids).toContain('punycode');
      expect(ids).toContain('non-standard-port');
      expect(ids).toContain('risky-tld');
    }
  });

  it('flags raw IPv4 executable downloads as High Risk', () => {
    const res = analyzeUrl('http://198.51.100.24/payload/installer.exe');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.riskLevel).toBe('High Risk');
      expect(res.result.indicators.some((i) => i.id === 'ip-hostname')).toBe(true);
      expect(res.result.indicators.some((i) => i.id === 'executable-download')).toBe(true);
    }
  });
});

describe('Password Checker Engine', () => {
  it('flags common passwords and word+sequence patterns like bhusan1234567890 as weak', () => {
    const weak = evaluatePasswordLocally('password123');
    expect(weak.isCommonPassword).toBe(true);
    expect(weak.strengthLabel === 'Very Weak' || weak.strengthLabel === 'Weak').toBe(true);

    const bhusan = evaluatePasswordLocally('bhusan1234567890');
    expect(bhusan.score).toBeLessThanOrEqual(30);
    expect(bhusan.strengthLabel === 'Very Weak' || bhusan.strengthLabel === 'Weak').toBe(true);
    expect(bhusan.patternsDetected.length).toBeGreaterThanOrEqual(2);

    const leet = evaluatePasswordLocally('P@ssw0rd123!');
    expect(leet.score).toBeLessThan(45);

    const walk = evaluatePasswordLocally('qwertyuiop1234');
    expect(walk.score).toBeLessThanOrEqual(26);

    const moderateMixed = evaluatePasswordLocally('bhusan6746@');
    expect(moderateMixed.strengthLabel).toBe('Moderate');
    expect(moderateMixed.score).toBeGreaterThanOrEqual(45);
    expect(moderateMixed.score).toBeLessThan(65);
  });

  it('rewards genuinely unpredictable multi-word passphrases and random strings', () => {
    const passphrase = evaluatePasswordLocally('Timber-Harbor-94-Lantern!Sky');
    expect(passphrase.score).toBeGreaterThanOrEqual(85);
    expect(passphrase.strengthLabel).toBe('Very Strong');

    const lowercasePassphrase = evaluatePasswordLocally('correct-horse-battery-staple');
    expect(lowercasePassphrase.score).toBeGreaterThanOrEqual(85);
    expect(lowercasePassphrase.strengthLabel).toBe('Very Strong');

    const random12 = evaluatePasswordLocally('xK9#mP2$vL7@');
    expect(random12.score).toBeGreaterThanOrEqual(85);
    expect(random12.strengthLabel).toBe('Very Strong');

    const random16 = evaluatePasswordLocally('Tr9!vQ4#mZ8$pL2@');
    expect(random16.score).toBeGreaterThanOrEqual(85);
    expect(random16.strengthLabel).toBe('Very Strong');

    const multiWordMixed = evaluatePasswordLocally('MyDogRunsFast!7492');
    expect(multiWordMixed.score).toBeGreaterThanOrEqual(85);
    expect(multiWordMixed.strengthLabel).toBe('Very Strong');
  });
});

describe('Email Security Header Engine', () => {
  it('detects Reply-To mismatch and SPF/DMARC failures honestly', () => {
    const sample = `From: "Billing" <billing@trusted.example>
Reply-To: collect@external.test
Authentication-Results: mx.example; spf=fail; dmarc=fail`;
    const res = analyzeEmailHeaders(sample);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.riskLevel).toBe('High Risk');
      expect(res.result.spfStatus).toContain('FAIL');
      expect(res.result.dkimStatus).toContain('Not present');
      expect(res.result.indicators.some((i) => i.id === 'reply-to-mismatch')).toBe(true);
    }
  });

  it('does not claim SPF/DKIM pass when headers are absent', () => {
    const minimal = `From: user@example.com\nSubject: Hello`;
    const res = analyzeEmailHeaders(minimal);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.spfStatus).toContain('Not present');
      expect(res.result.dkimStatus).toContain('Not present');
      expect(res.result.dmarcStatus).toContain('Not present');
    }
  });
});

describe('TruthLens File Validation', () => {
  it('rejects unsupported file formats and empty files', () => {
    const exe = new File(['MZ'], 'bad.exe', { type: 'application/octet-stream' });
    expect(validateImageFile(exe)).not.toBeNull();

    const emptyPng = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(emptyPng)).not.toBeNull();

    const validPng = new File([new Uint8Array([137, 80, 78, 71])], 'ok.png', { type: 'image/png' });
    expect(validateImageFile(validPng)).toBeNull();
  });

  it('distinguishes Camera EXIF, AI PNG metadata chunks, and stripped inconclusive images honestly', () => {
    // 1. Camera EXIF metadata present
    const cameraRes = assessImageOrigin({
      bytes: new Uint8Array([0xff, 0xd8, 0xff]),
      detectedFormat: 'JPEG',
      parsedExif: {
        Make: 'Apple',
        Model: 'iPhone 15 Pro',
        ISO: 100,
        FNumber: 1.78,
        DateTimeOriginal: '2026-10-01T10:00:00Z',
      },
      width: 4032,
      height: 3024,
    });
    expect(cameraRes.classification).toBe('Camera Metadata Present');
    expect(cameraRes.detectedProviderOrDevice).toContain('Apple');

    // 2. Build a minimal PNG with a tEXt "parameters" chunk from Stable Diffusion
    const encoder = new TextEncoder();
    const textPayload = encoder.encode('parameters\0a futuristic city\nSteps: 20, Sampler: Euler a, CFG scale: 7');
    const len = textPayload.length;
    const pngBytes = new Uint8Array(8 + 12 + len);
    pngBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); // PNG signature
    pngBytes[8] = (len >>> 24) & 0xff;
    pngBytes[9] = (len >>> 16) & 0xff;
    pngBytes[10] = (len >>> 8) & 0xff;
    pngBytes[11] = len & 0xff;
    pngBytes.set(encoder.encode('tEXt'), 12);
    pngBytes.set(textPayload, 16);

    expect(extractPngTextChunks(pngBytes).length).toBe(1);
    const aiPngRes = assessImageOrigin({
      bytes: pngBytes,
      detectedFormat: 'PNG',
      parsedExif: null,
      width: 1024,
      height: 1024,
    });
    expect(aiPngRes.classification).toBe('AI-Generation Metadata Detected');

    // 3. Stripped metadata -> Inconclusive (never fabricates a verdict)
    const strippedRes = assessImageOrigin({
      bytes: new Uint8Array([0xff, 0xd8, 0xff]),
      detectedFormat: 'JPEG',
      parsedExif: null,
      width: 1200,
      height: 800,
    });
    expect(strippedRes.classification).toBe('Inconclusive (Metadata Absent)');
  });
});

describe('Global Case-Insensitive Search', () => {
  it('matches modules, courses, scenarios, threat guides, and reports regardless of casing', () => {
    const upper = searchPlatform('PHISHGUARD', SAMPLE_DEMO_REPORTS, SAMPLE_DEMO_ACTIVITIES);
    const mixed = searchPlatform('pHiShGuArD', SAMPLE_DEMO_REPORTS, SAMPLE_DEMO_ACTIVITIES);
    expect(upper.length).toBeGreaterThan(0);
    expect(upper[0].label).toBe('PhishGuard');
    expect(mixed[0].label).toBe('PhishGuard');

    const courseMatch = searchPlatform('DIGITAL PRIVACY', [], []);
    expect(courseMatch.some((r) => r.kind === 'Course' && r.path === '/learning-academy')).toBe(true);

    const multiTerm = searchPlatform('RANSOMWARE awareness', [], []);
    expect(multiTerm.some((r) => r.kind === 'Threat Guide')).toBe(true);
  });

  it('finds related concepts via synonyms and similar spellings with typo tolerance', () => {
    const scamResults = searchPlatform('scam', [], []);
    expect(scamResults.some((r) => r.label === 'PhishGuard')).toBe(true);

    const mfaResults = searchPlatform('2FA', [], []);
    expect(mfaResults.some((r) => r.path === '/security-checkup' || r.path === '/cyberrange')).toBe(
      true
    );

    const typoResults = searchPlatform('phising', [], []);
    expect(typoResults.some((r) => r.label === 'PhishGuard' || r.label.includes('Phishing'))).toBe(
      true
    );
  });
});
