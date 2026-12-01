import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  FileImage,
  HelpCircle,
  Info,
  Layers,
  ScanEye,
  Upload,
} from 'lucide-react';
import {
  inspectImageLocally,
  type TruthLensResult,
  validateImageFile,
} from '../engines/truthlens';
import { useApp } from '../context/AppContext';
import { exportReportToPdf } from '../services/pdfExport';
import { NoticeBanner, PageHeader } from '../components/ui/Primitives';
import type { AnalysisReport } from '../types/cybershield';

export function TruthLensPage() {
  const { recordAnalysis, pushToast } = useApp();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<TruthLensResult | null>(null);
  const [savedReport, setSavedReport] = useState<AnalysisReport | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = async (file: File) => {
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError(null);
    setLoading(true);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);

    try {
      const inspected = await inspectImageLocally(file);
      setResult(inspected);

      const findings = [
        { label: 'Origin Assessment', value: inspected.originAssessment.classification },
        {
          label: 'Detected Device / Generator',
          value: inspected.originAssessment.detectedProviderOrDevice || 'None detected',
        },
        { label: 'File Name', value: inspected.fileName },
        { label: 'Detected Format', value: inspected.detectedFormat },
        { label: 'Dimensions', value: `${inspected.width} × ${inspected.height} px` },
        { label: 'File Size', value: `${(inspected.fileSizeBytes / 1024).toFixed(1)} KB` },
        { label: 'Aspect Ratio', value: inspected.aspectRatio },
        {
          label: 'Transparency',
          value: inspected.hasTransparentPixels
            ? 'Transparent pixels present'
            : inspected.supportsAlpha
              ? 'Alpha channel supported (opaque)'
              : 'No alpha channel',
        },
        {
          label: 'EXIF Metadata',
          value: inspected.exifAvailable
            ? `${inspected.exifFields.length} fields detected`
            : 'Unavailable / Stripped',
        },
      ];

      const report = await recordAnalysis({
        module: 'truthlens',
        moduleLabel: 'TruthLens',
        action: 'Inspected image properties & provenance',
        target: `${inspected.fileName} (${inspected.originAssessment.classification})`,
        riskLevel:
          inspected.originAssessment.classification === 'AI-Generation Metadata Detected' ||
          !inspected.extensionMatchesBinary
            ? 'Suspicious'
            : 'Informational',
        title: `TruthLens Inspection: ${inspected.fileName}`,
        summary: inspected.explanation.join(' '),
        indicators: inspected.unusualIndicators,
        findings,
        recommendations: inspected.verificationTips,
        limitations: inspected.limitations,
      });
      setSavedReport(report);
      pushToast({
        title: 'Image Inspected Locally',
        description: `${inspected.originAssessment.classification} • ${inspected.width}×${inspected.height}`,
        variant: 'success',
      });
    } catch {
      setError('Failed to parse image properties. Ensure the file is a valid JPG, PNG, or WEBP image.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="TruthLens — Image Intelligence"
        subtitle="100% browser-local inspection of image dimensions, binary format, transparency, and EXIF metadata."
        badge="Core Engine #2"
      />

      <NoticeBanner variant="info" title="Honest Forensic Boundaries">
        Images are analyzed strictly inside your browser and are never uploaded externally.
        TruthLens does <strong>not</strong> claim definitive deepfake or AI-generated image
        detection, and missing EXIF metadata alone never proves tampering.
      </NoticeBanner>

      {/* Upload Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`cs-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-8 text-center transition ${
          dragging
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-slate-300 hover:border-blue-500/50 dark:border-cs-border'
        }`}
      >
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <Upload className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Drop an image here or click to browse
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Supports JPG, JPEG, PNG, and WEBP up to 25 MB • Processed locally
        </p>
      </label>

      {error && (
        <NoticeBanner variant="error" title="File Validation Error">
          {error}
        </NoticeBanner>
      )}

      {loading && (
        <div className="cs-card flex items-center justify-center gap-3 p-8 text-sm text-slate-600 dark:text-slate-300">
          <ScanEye className="h-5 w-5 animate-pulse text-blue-500" />
          Inspecting binary headers and EXIF metadata locally...
        </div>
      )}

      {result && !loading && (
        <div className="space-y-6">
          {/* Origin & Provenance Classification */}
          {(() => {
            const origin = result.originAssessment;
            const isAi = origin.classification === 'AI-Generation Metadata Detected';
            const isCam = origin.classification === 'Camera Metadata Present';
            const isSoft = origin.classification === 'Software-Edited / Graphic Export';
            const borderTone = isAi
              ? 'border-amber-500/40 bg-amber-500/5'
              : isCam
                ? 'border-emerald-500/40 bg-emerald-500/5'
                : isSoft
                  ? 'border-cyan-500/40 bg-cyan-500/5'
                  : 'border-slate-300 dark:border-cs-border';
            const badgeTone = isAi
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : isCam
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : isSoft
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'bg-slate-500/15 text-slate-700 dark:text-slate-300';
            const OriginIcon = isAi
              ? Cpu
              : isCam
                ? Camera
                : isSoft
                  ? Layers
                  : HelpCircle;

            return (
              <div className={`cs-card space-y-4 p-5 sm:p-6 ${borderTone}`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className={`rounded-xl p-2.5 ${badgeTone}`}>
                      <OriginIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Origin & Provenance Assessment ({origin.confidenceLabel})
                      </p>
                      <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                        {origin.classification}
                      </h2>
                    </div>
                  </div>
                  {origin.detectedProviderOrDevice && (
                    <span className={`self-start rounded-full px-3 py-1 text-xs font-semibold ${badgeTone}`}>
                      {origin.detectedProviderOrDevice}
                    </span>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {origin.summary}
                </p>

                {origin.signals.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {origin.signals.map((sig, idx) => (
                      <div
                        key={`${sig.label}-${idx}`}
                        className="rounded-lg border border-slate-200 bg-white/70 p-3 dark:border-cs-border dark:bg-cs-surface/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {sig.label}
                          </span>
                          <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-600 dark:text-blue-400">
                            {sig.category}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {sig.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {origin.extractedTextChunks.length > 0 && (
                  <div className="border-t border-slate-200 pt-3 dark:border-cs-border">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Embedded PNG Text Chunks ({origin.extractedTextChunks.length})
                    </p>
                    <div className="max-h-40 space-y-1.5 overflow-y-auto">
                      {origin.extractedTextChunks.map((chunk, i) => (
                        <div
                          key={`${chunk.key}-${i}`}
                          className="rounded border border-slate-200 bg-slate-950 p-2.5 font-mono text-[11px] text-cyan-300 dark:border-cs-border"
                        >
                          <span className="font-semibold text-blue-400">{chunk.key}: </span>
                          <span className="break-all">{chunk.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Preview */}
            <div className="cs-card flex flex-col justify-between p-5">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <FileImage className="h-4 w-4 text-blue-500" />
                  Image Preview
                </h3>
                {previewUrl && (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950/30 dark:border-cs-border">
                    <img
                      src={previewUrl}
                      alt={result.fileName}
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                )}
              </div>
              {savedReport && (
                <button
                  type="button"
                  onClick={() => exportReportToPdf(savedReport)}
                  className="cs-btn-primary mt-4 w-full text-xs"
                >
                  <Download className="h-4 w-4" />
                  Download Analysis PDF Report
                </button>
              )}
            </div>

            {/* Technical Properties */}
            <div className="cs-card p-5 lg:col-span-2">
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                Basic Image Properties
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="cs-card-elevated p-3">
                  <p className="text-[11px] uppercase text-slate-500">File Name</p>
                  <p className="mt-1 truncate font-mono text-xs font-medium text-slate-900 dark:text-white">
                    {result.fileName}
                  </p>
                </div>
                <div className="cs-card-elevated p-3">
                  <p className="text-[11px] uppercase text-slate-500">Binary Format & Signature</p>
                  <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                    {result.detectedFormat}{' '}
                    <span className="text-slate-500">
                      ({result.extensionMatchesBinary ? 'Matches extension' : 'Extension mismatch'})
                    </span>
                  </p>
                </div>
                <div className="cs-card-elevated p-3">
                  <p className="text-[11px] uppercase text-slate-500">Dimensions & Aspect</p>
                  <p className="mt-1 font-mono text-xs font-medium text-slate-900 dark:text-white">
                    {result.width} × {result.height} px ({result.megapixels} MP • {result.aspectRatio})
                  </p>
                </div>
                <div className="cs-card-elevated p-3">
                  <p className="text-[11px] uppercase text-slate-500">File Size & MIME</p>
                  <p className="mt-1 font-mono text-xs font-medium text-slate-900 dark:text-white">
                    {(result.fileSizeBytes / 1024).toFixed(1)} KB ({result.declaredMime})
                  </p>
                </div>
                <div className="cs-card-elevated p-3 sm:col-span-2">
                  <p className="text-[11px] uppercase text-slate-500">Transparency Analysis</p>
                  <p className="mt-1 text-xs font-medium text-slate-900 dark:text-white">
                    {result.hasTransparentPixels
                      ? 'Transparent pixels detected (alpha channel active)'
                      : result.supportsAlpha
                        ? 'Alpha channel supported by format, all sampled pixels opaque'
                        : 'Opaque format (no alpha transparency channel)'}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Plain-Language Summary
                </h4>
                {result.explanation.map((line) => (
                  <p key={line} className="text-xs text-slate-600 dark:text-slate-300">
                    • {line}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* EXIF + Unavailable + Unusual + Verification */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="cs-card p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                Available EXIF Metadata ({result.exifFields.length})
              </h3>
              {result.exifFields.length === 0 ? (
                <p className="rounded-lg border border-slate-200 p-3 text-xs text-slate-600 dark:border-cs-border dark:text-slate-400">
                  No EXIF metadata tags were found in this image.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-cs-border">
                  {result.exifFields.map((field) => (
                    <div key={field.key} className="flex justify-between gap-4 py-2 text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        {field.key}
                      </span>
                      <span className="text-right font-mono text-slate-900 dark:text-white">
                        {field.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {result.unavailableItems.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Unavailable Metadata Fields
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {result.unavailableItems.map((u) => (
                      <li key={u}>• {u}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="cs-card p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  Notable Observations
                </h3>
                <div className="space-y-2.5">
                  {result.unusualIndicators.map((ind) => (
                    <div
                      key={ind.id}
                      className="rounded-lg border border-slate-200 p-3 dark:border-cs-border"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {ind.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {ind.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cs-card p-5">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Further Verification Steps
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {result.verificationTips.map((tip) => (
                    <li key={tip}>• {tip}</li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-slate-200 pt-3 dark:border-cs-border">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Info className="h-3.5 w-3.5 text-blue-500" />
                    Limitations
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {result.limitations.map((l) => (
                      <li key={l}>- {l}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
