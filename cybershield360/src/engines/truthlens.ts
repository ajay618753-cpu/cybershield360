import exifr from 'exifr';
import type { AnalysisIndicator } from '../types/cybershield';

export type ImageOriginClassification =
  | 'AI-Generation Metadata Detected'
  | 'Camera Metadata Present'
  | 'Software-Edited / Graphic Export'
  | 'Inconclusive (Metadata Absent)';

export interface ImageOriginAssessment {
  classification: ImageOriginClassification;
  confidenceLabel:
    | 'Embedded Provenance Detected'
    | 'Camera EXIF Metadata Present'
    | 'Software Metadata Only'
    | 'Inconclusive (No Provenance Metadata)';
  summary: string;
  detectedProviderOrDevice: string | null;
  signals: Array<{ label: string; detail: string; category: 'ai' | 'camera' | 'software' | 'hint' }>;
  extractedTextChunks: Array<{ key: string; value: string }>;
}

export interface TruthLensResult {
  fileName: string;
  fileSizeBytes: number;
  declaredMime: string;
  detectedFormat: 'JPEG' | 'PNG' | 'WEBP' | 'Unknown';
  extensionMatchesBinary: boolean;
  width: number;
  height: number;
  aspectRatio: string;
  megapixels: string;
  supportsAlpha: boolean;
  hasTransparentPixels: boolean;
  exifAvailable: boolean;
  exifFields: Array<{ key: string; value: string }>;
  originAssessment: ImageOriginAssessment;
  unavailableItems: string[];
  unusualIndicators: AnalysisIndicator[];
  explanation: string[];
  verificationTips: string[];
  limitations: string[];
  analyzedAt: string;
}

const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SUPPORTED_EXT = /\.(jpe?g|png|webp)$/i;

const AI_TEXT_SIGNATURES: Array<{ pattern: RegExp; provider: string; reason: string }> = [
  {
    pattern: /trainedAlgorithmicMedia/i,
    provider: 'IPTC DigitalSourceType (AI Generated)',
    reason: 'Standard IPTC DigitalSourceType "trainedAlgorithmicMedia" tag was found embedded in metadata.',
  },
  {
    pattern: /compositeWithTrainedAlgorithmicMedia/i,
    provider: 'IPTC Composite AI Media',
    reason: 'IPTC tag indicates content edited or composited with generative AI.',
  },
  {
    pattern: /dall-?e|openai|chatgpt/i,
    provider: 'OpenAI / DALL-E / ChatGPT',
    reason: 'Metadata contains OpenAI / DALL-E / ChatGPT provenance identifiers.',
  },
  {
    pattern: /made with google ai|google generative ai|imagen|synthid/i,
    provider: 'Google AI / Imagen / Gemini',
    reason: 'Metadata contains Google AI generative provenance markers.',
  },
  {
    pattern: /midjourney/i,
    provider: 'Midjourney',
    reason: 'Metadata references Midjourney generation tags.',
  },
  {
    pattern: /comfyui/i,
    provider: 'ComfyUI / Stable Diffusion',
    reason: 'Embedded ComfyUI node workflow or prompt metadata detected.',
  },
  {
    pattern: /automatic1111|stable diffusion|sd-metadata|novelai|invokeai/i,
    provider: 'Stable Diffusion / Diffusion Pipeline',
    reason: 'Embedded diffusion generator metadata detected.',
  },
  {
    pattern: /adobe firefly|firefly/i,
    provider: 'Adobe Firefly',
    reason: 'Adobe Firefly generative provenance tag detected.',
  },
  {
    pattern: /\bsteps:\s*\d+.*\bsampler:|\bcfg scale:\s*[\d.]+/i,
    provider: 'Diffusion Model Parameters',
    reason: 'Generation parameters (Steps / Sampler / CFG scale) found in image text metadata.',
  },
];

const EDITING_SOFTWARE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /adobe photoshop/i, label: 'Adobe Photoshop' },
  { pattern: /lightroom/i, label: 'Adobe Lightroom' },
  { pattern: /gimp/i, label: 'GIMP' },
  { pattern: /canva/i, label: 'Canva' },
  { pattern: /figma/i, label: 'Figma' },
  { pattern: /snapseed/i, label: 'Snapseed' },
  { pattern: /picsart/i, label: 'PicsArt' },
  { pattern: /snipping tool|screencapture|screenshot/i, label: 'Screen Capture Utility' },
];

const COMMON_AI_DIMENSIONS = new Set([
  '512x512',
  '768x768',
  '1024x1024',
  '1024x1792',
  '1792x1024',
  '896x1152',
  '1152x896',
  '832x1216',
  '1216x832',
  '1344x768',
  '768x1344',
]);

export function detectMagicFormat(bytes: Uint8Array): 'JPEG' | 'PNG' | 'WEBP' | 'Unknown' {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'JPEG';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'PNG';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'WEBP';
  }
  return 'Unknown';
}

export function extractPngTextChunks(bytes: Uint8Array): Array<{ key: string; value: string }> {
  if (detectMagicFormat(bytes) !== 'PNG') return [];
  const chunks: Array<{ key: string; value: string }> = [];
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let offset = 8; // skip PNG signature

  while (offset + 12 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3]) >>>
      0;
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > bytes.length) break;

    if (type === 'tEXt') {
      const slice = bytes.subarray(dataStart, dataEnd);
      const nulIdx = slice.indexOf(0);
      if (nulIdx > 0) {
        const key = decoder.decode(slice.subarray(0, nulIdx)).trim();
        const value = decoder.decode(slice.subarray(nulIdx + 1)).trim();
        if (key && value) {
          chunks.push({ key, value: value.slice(0, 600) });
        }
      }
    } else if (type === 'iTXt') {
      const slice = bytes.subarray(dataStart, dataEnd);
      const nul1 = slice.indexOf(0);
      if (nul1 > 0 && nul1 + 3 < slice.length) {
        const key = decoder.decode(slice.subarray(0, nul1)).trim();
        const compressionFlag = slice[nul1 + 1];
        if (compressionFlag === 0) {
          // skip compressionMethod (1 byte), then languageTag\0, translatedKeyword\0
          const nul2 = slice.indexOf(0, nul1 + 3);
          const nul3 = nul2 >= 0 ? slice.indexOf(0, nul2 + 1) : -1;
          if (nul3 >= 0) {
            const value = decoder.decode(slice.subarray(nul3 + 1)).trim();
            if (key && value) {
              chunks.push({ key, value: value.slice(0, 600) });
            }
          }
        }
      }
    }

    if (type === 'IEND') break;
    offset = dataEnd + 4; // skip 4-byte CRC
  }

  return chunks;
}

function decodeBoundedAsciiMetadata(bytes: Uint8Array): string {
  // Scan metadata-bearing prefix/chunks safely (cap at 512 KB for performance)
  const slice = bytes.subarray(0, Math.min(bytes.length, 512 * 1024));
  let out = '';
  for (let i = 0; i < slice.length; i++) {
    const c = slice[i];
    out += c >= 32 && c <= 126 ? String.fromCharCode(c) : ' ';
  }
  return out;
}

export function assessImageOrigin(params: {
  bytes: Uint8Array;
  detectedFormat: 'JPEG' | 'PNG' | 'WEBP' | 'Unknown';
  parsedExif: Record<string, unknown> | null;
  width: number;
  height: number;
}): ImageOriginAssessment {
  const { bytes, detectedFormat, parsedExif, width, height } = params;
  const pngChunks = extractPngTextChunks(bytes);
  const rawMetaText = decodeBoundedAsciiMetadata(bytes);

  const exifStrings: string[] = [];
  if (parsedExif) {
    for (const k of ['Software', 'ImageDescription', 'UserComment', 'Artist', 'Copyright', 'CreatorTool']) {
      const val = parsedExif[k];
      if (typeof val === 'string' && val.trim()) {
        exifStrings.push(val.trim());
      }
    }
  }

  const combinedMeta = [
    ...pngChunks.map((c) => `${c.key}: ${c.value}`),
    ...exifStrings,
    rawMetaText,
  ].join('\n');

  const signals: ImageOriginAssessment['signals'] = [];
  let detectedAiProvider: string | null = null;

  // 1. Check PNG prompt / workflow / parameters keys explicitly
  for (const chunk of pngChunks) {
    const keyLower = chunk.key.toLowerCase();
    if (keyLower === 'parameters' || keyLower === 'prompt' || keyLower === 'workflow' || keyLower === 'sd-metadata') {
      detectedAiProvider = detectedAiProvider || `Embedded PNG "${chunk.key}" chunk`;
      signals.push({
        label: `PNG Metadata Chunk (${chunk.key})`,
        detail: `Contains generative AI prompt/pipeline configuration (${chunk.value.slice(0, 120)}${chunk.value.length > 120 ? '...' : ''}).`,
        category: 'ai',
      });
    }
  }

  // 2. Check known AI provenance signatures (IPTC DigitalSourceType, C2PA/XMP, OpenAI, Google AI, Midjourney, SD)
  for (const sig of AI_TEXT_SIGNATURES) {
    if (sig.pattern.test(combinedMeta)) {
      detectedAiProvider = detectedAiProvider || sig.provider;
      signals.push({
        label: sig.provider,
        detail: sig.reason,
        category: 'ai',
      });
    }
  }

  const hasC2paMarker = /c2pa|ca\.contentauth|jumb/i.test(rawMetaText);
  if (hasC2paMarker) {
    signals.push({
      label: 'C2PA / Content Credentials Marker',
      detail: 'Binary metadata contains C2PA / JUMBF provenance container identifiers.',
      category: detectedAiProvider ? 'ai' : 'software',
    });
  }

  // 3. Check Camera hardware EXIF evidence
  const make = typeof parsedExif?.Make === 'string' ? parsedExif.Make.trim() : '';
  const model = typeof parsedExif?.Model === 'string' ? parsedExif.Model.trim() : '';
  const lens = typeof parsedExif?.LensModel === 'string' ? parsedExif.LensModel.trim() : '';
  const hasExposure =
    parsedExif?.ExposureTime !== undefined ||
    parsedExif?.FNumber !== undefined ||
    parsedExif?.ISO !== undefined ||
    parsedExif?.FocalLength !== undefined;
  const hasCaptureTime = parsedExif?.DateTimeOriginal !== undefined;

  if (make || model) {
    signals.push({
      label: 'Camera Hardware Make / Model',
      detail: `${[make, model].filter(Boolean).join(' ')}${lens ? ` (${lens})` : ''}`,
      category: 'camera',
    });
  }
  if (hasExposure) {
    const parts = [
      parsedExif?.FocalLength ? `${parsedExif.FocalLength}mm` : '',
      parsedExif?.FNumber ? `f/${parsedExif.FNumber}` : '',
      parsedExif?.ExposureTime ? `${parsedExif.ExposureTime}s` : '',
      parsedExif?.ISO ? `ISO ${parsedExif.ISO}` : '',
    ].filter(Boolean);
    signals.push({
      label: 'Optical / Sensor Exposure Telemetry',
      detail: parts.join(' • '),
      category: 'camera',
    });
  }
  if (hasCaptureTime) {
    signals.push({
      label: 'Original Camera Capture Timestamp',
      detail:
        parsedExif?.DateTimeOriginal instanceof Date
          ? parsedExif.DateTimeOriginal.toISOString()
          : String(parsedExif?.DateTimeOriginal),
      category: 'camera',
    });
  }
  if (/digitalCapture/i.test(rawMetaText)) {
    signals.push({
      label: 'IPTC DigitalSourceType: digitalCapture',
      detail: 'Metadata declares original camera/sensor capture.',
      category: 'camera',
    });
  }

  // 4. Check editing software markers
  const softwareVal = typeof parsedExif?.Software === 'string' ? parsedExif.Software.trim() : '';
  let detectedEditor: string | null = null;
  for (const ed of EDITING_SOFTWARE_PATTERNS) {
    if (ed.pattern.test(`${softwareVal} ${rawMetaText}`)) {
      detectedEditor = ed.label;
      signals.push({
        label: `Editing / Export Software (${ed.label})`,
        detail: `Metadata references ${ed.label}.`,
        category: 'software',
      });
      break;
    }
  }
  if (softwareVal && !detectedEditor && !detectedAiProvider) {
    detectedEditor = softwareVal;
    signals.push({
      label: 'EXIF Software Tag',
      detail: `Saved or processed by "${softwareVal}".`,
      category: 'software',
    });
  }

  // 5. Determine classification honestly
  if (detectedAiProvider) {
    return {
      classification: 'AI-Generation Metadata Detected',
      confidenceLabel: 'Embedded Provenance Detected',
      summary: `Embedded provenance metadata indicates this image was generated or processed using AI tools (${detectedAiProvider}).`,
      detectedProviderOrDevice: detectedAiProvider,
      signals,
      extractedTextChunks: pngChunks,
    };
  }

  const cameraScore = (make || model ? 2 : 0) + (hasExposure ? 1 : 0) + (hasCaptureTime ? 1 : 0);
  if (cameraScore >= 2) {
    const deviceName = [make, model].filter(Boolean).join(' ') || 'Camera Hardware EXIF';
    return {
      classification: 'Camera Metadata Present',
      confidenceLabel: 'Camera EXIF Metadata Present',
      summary: `Hardware camera EXIF tags (${deviceName}) and capture settings were found, consistent with a photograph taken by a camera or smartphone. Note: EXIF headers can still be edited by external tools.`,
      detectedProviderOrDevice: deviceName,
      signals,
      extractedTextChunks: pngChunks,
    };
  }

  if (detectedEditor) {
    return {
      classification: 'Software-Edited / Graphic Export',
      confidenceLabel: 'Software Metadata Only',
      summary: `No camera hardware or explicit AI generator provenance tags were found, but software metadata (${detectedEditor}) is present.`,
      detectedProviderOrDevice: detectedEditor,
      signals,
      extractedTextChunks: pngChunks,
    };
  }

  const dimKey = `${width}x${height}`;
  if (width > 0 && height > 0 && COMMON_AI_DIMENSIONS.has(dimKey) && (detectedFormat === 'PNG' || detectedFormat === 'WEBP')) {
    signals.push({
      label: `Common Generative Preset Dimensions (${width}×${height})`,
      detail:
        'Resolution matches a common AI image output size, though cropped photos, screenshots, and web graphics can share identical dimensions. This is NOT proof of AI generation.',
      category: 'hint',
    });
  }

  return {
    classification: 'Inconclusive (Metadata Absent)',
    confidenceLabel: 'Inconclusive (No Provenance Metadata)',
    summary:
      'Neither camera hardware EXIF tags nor embedded AI provenance markers (C2PA, IPTC DigitalSourceType, or generator chunks) were found. Messaging apps and social platforms routinely strip metadata from both real photos and AI images, and TruthLens does not run a neural pixel deepfake detector.',
    detectedProviderOrDevice: null,
    signals,
    extractedTextChunks: pngChunks,
  };
}

function pngSupportsAlpha(bytes: Uint8Array): boolean {
  if (bytes.length < 26) return false;
  const colorType = bytes[25];
  return colorType === 4 || colorType === 6;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function formatAspect(w: number, h: number): string {
  if (!w || !h) return 'Unknown';
  const d = gcd(w, h);
  return `${Math.round(w / d)}:${Math.round(h / d)}`;
}

async function inspectImagePixels(
  file: File
): Promise<{ width: number; height: number; hasTransparentPixels: boolean }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode image dimensions'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth;
    const height = img.naturalHeight;

    const scale = Math.min(1, 256 / Math.max(width, height, 1));
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    let hasTransparentPixels = false;
    if (ctx) {
      ctx.drawImage(img, 0, 0, cw, ch);
      const data = ctx.getImageData(0, 0, cw, ch).data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 255) {
          hasTransparentPixels = true;
          break;
        }
      }
    }
    return { width, height, hasTransparentPixels };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateImageFile(file: File): string | null {
  if (!SUPPORTED_TYPES.has(file.type) && !SUPPORTED_EXT.test(file.name)) {
    return 'Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size === 0) {
    return 'The selected file is empty (0 bytes).';
  }
  if (file.size > 25 * 1024 * 1024) {
    return 'File exceeds the 25 MB local browser inspection limit.';
  }
  return null;
}

export async function inspectImageLocally(file: File): Promise<TruthLensResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const detectedFormat = detectMagicFormat(bytes);

  const ext = file.name.split('.').pop()?.toUpperCase() || '';
  const normalizedExt = ext === 'JPG' ? 'JPEG' : ext;
  const extensionMatchesBinary =
    detectedFormat !== 'Unknown' && (!normalizedExt || normalizedExt === detectedFormat);

  const { width, height, hasTransparentPixels } = await inspectImagePixels(file);
  const supportsAlpha =
    detectedFormat === 'PNG'
      ? pngSupportsAlpha(bytes) || hasTransparentPixels
      : detectedFormat === 'WEBP'
        ? hasTransparentPixels
        : false;

  let parsedExif: Record<string, unknown> | null = null;
  try {
    parsedExif = (await exifr.parse(buffer, {
      tiff: true,
      exif: true,
      gps: true,
      ifd0: true,
      xmp: true,
      iptc: true,
    } as Record<string, unknown>)) as Record<string, unknown> | null;
  } catch {
    parsedExif = null;
  }

  const originAssessment = assessImageOrigin({
    bytes,
    detectedFormat,
    parsedExif,
    width,
    height,
  });

  const exifFields: Array<{ key: string; value: string }> = [];
  const candidateKeys = [
    'Make',
    'Model',
    'LensModel',
    'Software',
    'DateTimeOriginal',
    'CreateDate',
    'ModifyDate',
    'Orientation',
    'ColorSpace',
    'ExposureTime',
    'FNumber',
    'ISO',
    'FocalLength',
  ];

  if (parsedExif) {
    for (const k of candidateKeys) {
      const val = parsedExif[k];
      if (val !== undefined && val !== null && val !== '') {
        exifFields.push({
          key: k,
          value: val instanceof Date ? val.toISOString() : String(val),
        });
      }
    }
    if (parsedExif.latitude !== undefined && parsedExif.longitude !== undefined) {
      exifFields.push({
        key: 'GPS Location Tag',
        value: 'Present in EXIF metadata (privacy-sensitive: coordinates redacted in summary)',
      });
    }
  }

  const exifAvailable = exifFields.length > 0;
  const unavailableItems: string[] = [];
  if (!exifAvailable) {
    unavailableItems.push('Camera Make / Model', 'Capture Timestamp (DateTimeOriginal)', 'Exposure / Lens Settings');
  } else {
    if (!parsedExif?.Make && !parsedExif?.Model) unavailableItems.push('Camera Make / Model');
    if (!parsedExif?.DateTimeOriginal) unavailableItems.push('Original Capture Timestamp');
    if (parsedExif?.latitude === undefined) unavailableItems.push('GPS Coordinates');
  }

  const unusualIndicators: AnalysisIndicator[] = [];
  if (originAssessment.classification === 'AI-Generation Metadata Detected') {
    unusualIndicators.push({
      id: 'ai-provenance-detected',
      label: `AI-Generation Metadata Detected (${originAssessment.detectedProviderOrDevice})`,
      severity: 'medium',
      description: originAssessment.summary,
    });
  }

  if (!extensionMatchesBinary) {
    unusualIndicators.push({
      id: 'format-mismatch',
      label: 'File Extension vs Binary Signature Mismatch',
      severity: 'medium',
      description: `File name "${file.name}" suggests ${normalizedExt || 'another format'}, whereas binary magic bytes indicate ${detectedFormat}.`,
    });
  }

  const softwareVal = parsedExif?.Software ? String(parsedExif.Software) : '';
  if (softwareVal) {
    unusualIndicators.push({
      id: 'editing-software-tag',
      label: 'Software Processing Tag Detected',
      severity: 'info',
      description: `EXIF Software tag is "${softwareVal}", which indicates the file was saved or processed by software after capture.`,
    });
  }

  if (parsedExif?.latitude !== undefined) {
    unusualIndicators.push({
      id: 'gps-privacy-notice',
      label: 'Embedded GPS Metadata Found',
      severity: 'low',
      description:
        'This image contains embedded location coordinates. Sharing unstripped originals publicly can reveal physical location history.',
    });
  }

  if (!exifAvailable && originAssessment.extractedTextChunks.length === 0) {
    unusualIndicators.push({
      id: 'no-exif-present',
      label: 'EXIF & Provenance Metadata Absent or Stripped',
      severity: 'info',
      description:
        'No EXIF or provenance metadata was found. Messaging apps, social networks, screenshots, and web export tools routinely strip metadata—absence alone cannot distinguish an edited photo from an AI image.',
    });
  }

  const explanation = [
    `Origin Assessment: ${originAssessment.classification} — ${originAssessment.summary}`,
    `Binary header check identified ${detectedFormat} format (${width} × ${height} pixels, ${(file.size / 1024).toFixed(1)} KB).`,
    exifAvailable
      ? `Found ${exifFields.length} EXIF metadata fields locally inside the image file.`
      : 'No embedded EXIF camera or software metadata was present in this file.',
    hasTransparentPixels
      ? 'Actual transparent pixels (alpha < 255) were detected, typical of PNG/WEBP graphics, overlays, or cutouts.'
      : supportsAlpha
        ? 'Format supports an alpha channel, though sampled pixels are fully opaque.'
        : 'Format does not store alpha transparency.',
  ];

  const verificationTips = [
    'If provenance is inconclusive after social-media compression, request the original unedited file or check Content Credentials (C2PA) at contentcredentials.org.',
    'Perform a reverse image search across reputable search engines to check earlier publication dates and context.',
    'If sharing personal photos online, consider stripping embedded GPS and device EXIF metadata beforehand.',
  ];

  const limitations = [
    'TruthLens determines Camera vs. AI-Generated origin strictly from embedded technical provenance (EXIF hardware tags, PNG tEXt/iTXt chunks, IPTC DigitalSourceType, XMP, and C2PA markers).',
    'TruthLens processes images 100% locally in your browser and does NOT run an ML/neural deepfake pixel detector.',
    'When metadata has been stripped (common on WhatsApp, X, Instagram, or screenshots), TruthLens reports "Inconclusive (Metadata Absent)" instead of guessing.',
  ];

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    declaredMime: file.type || 'Unavailable',
    detectedFormat,
    extensionMatchesBinary,
    width,
    height,
    aspectRatio: formatAspect(width, height),
    megapixels: ((width * height) / 1_000_000).toFixed(2),
    supportsAlpha,
    hasTransparentPixels,
    exifAvailable,
    exifFields,
    originAssessment,
    unavailableItems,
    unusualIndicators,
    explanation,
    verificationTips,
    limitations,
    analyzedAt: new Date().toISOString(),
  };
}
