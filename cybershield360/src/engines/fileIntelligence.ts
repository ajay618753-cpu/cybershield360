import type { AnalysisIndicator, RiskLevel } from '../types/cybershield';

export interface FileIntelligenceResult {
  fileName: string;
  fileSizeBytes: number;
  declaredMime: string;
  extension: string;
  magicSignature: string;
  sha256: string;
  lastModified: string;
  riskLevel: RiskLevel;
  indicators: AnalysisIndicator[];
  findings: Array<{ label: string; value: string }>;
  recommendations: string[];
  limitations: string[];
}

function detectFileSignature(bytes: Uint8Array): string {
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'PDF Document (%PDF)';
  }
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return 'ZIP / Office OpenXML Container (PK)';
  }
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return 'Windows PE / Executable (MZ)';
  }
  if (bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    return 'ELF Binary (Linux/Unix)';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'JPEG Image';
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'PNG Image';
  }
  return 'Plain Text / Unrecognized Binary Header';
}

export async function analyzeFileLocally(file: File): Promise<FileIntelligenceResult> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const sha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  const headBytes = new Uint8Array(buffer.slice(0, 16));
  const magicSignature = detectFileSignature(headBytes);

  const parts = file.name.split('.');
  const extension = parts.length > 1 ? `.${parts[parts.length - 1].toLowerCase()}` : 'None';

  const indicators: AnalysisIndicator[] = [];
  let riskLevel: RiskLevel = 'Informational';

  const executableExts = new Set(['.exe', '.bat', '.cmd', '.scr', '.ps1', '.vbs', '.msi', '.dll', '.js']);
  if (parts.length >= 3 && executableExts.has(extension)) {
    riskLevel = 'High Risk';
    indicators.push({
      id: 'double-extension',
      label: 'Double-Extension Executable Filename',
      severity: 'high',
      description: `Filename "${file.name}" uses multiple dots ending in executable extension "${extension}". Attackers use names like "invoice.pdf.exe" to disguise executables.`,
    });
  } else if (executableExts.has(extension) || magicSignature.includes('Executable') || magicSignature.includes('ELF')) {
    riskLevel = 'Suspicious';
    indicators.push({
      id: 'executable-binary',
      label: 'Executable or Script File Detected',
      severity: 'medium',
      description: `This file has an executable extension (${extension}) or binary header (${magicSignature}). Only run executables from verified, trusted sources.`,
    });
  }

  if (file.size === 0) {
    indicators.push({
      id: 'zero-byte-file',
      label: 'Zero-Byte Empty File',
      severity: 'info',
      description: 'The uploaded file contains 0 bytes.',
    });
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    declaredMime: file.type || 'Unavailable (browser did not assign MIME type)',
    extension,
    magicSignature,
    sha256,
    lastModified: new Date(file.lastModified).toISOString(),
    riskLevel,
    indicators,
    findings: [
      { label: 'File Name', value: file.name },
      { label: 'File Size', value: `${file.size.toLocaleString()} bytes` },
      { label: 'Extension', value: extension },
      { label: 'Declared MIME', value: file.type || 'Unavailable' },
      { label: 'Header Signature', value: magicSignature },
      { label: 'SHA-256 Digest', value: sha256 },
    ],
    recommendations: [
      'Use the SHA-256 fingerprint to verify file integrity against official publisher checksums.',
      'If the file came from an unexpected sender, scan it with updated endpoint antivirus before opening.',
    ],
    limitations: [
      'Generating a SHA-256 cryptographic hash identifies the exact file bytes—it does NOT constitute malware detection or antivirus scanning.',
      'Files are processed locally inside your browser and are never executed or uploaded.',
    ],
  };
}
