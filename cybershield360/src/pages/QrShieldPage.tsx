import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, QrCode, ShieldAlert, Upload } from 'lucide-react';
import { analyzeUrl, type PhishGuardResult } from '../engines/phishguard';
import { useApp } from '../context/AppContext';
import { NoticeBanner, PageHeader, RiskBadge } from '../components/ui/Primitives';

export function QrShieldPage() {
  const { recordAnalysis, pushToast } = useApp();
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [urlAnalysis, setUrlAnalysis] = useState<PhishGuardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const processDecodedPayload = async (payload: string) => {
    setDecodedText(payload);
    setError(null);

    const urlMatch = payload.match(/https?:\/\/[^\s]+/i) || (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(payload.trim()) ? [payload.trim()] : null);
    let pgResult: PhishGuardResult | null = null;
    if (urlMatch) {
      const evaluated = analyzeUrl(urlMatch[0]);
      if (evaluated.ok) {
        pgResult = evaluated.result;
      }
    }
    setUrlAnalysis(pgResult);

    await recordAnalysis({
      module: 'qr-shield',
      moduleLabel: 'QR Shield',
      action: 'Decoded QR payload',
      target: payload.slice(0, 100),
      riskLevel: pgResult ? pgResult.riskLevel : 'Informational',
      riskScore: pgResult?.riskScore,
      title: 'QR Shield Inspection',
      summary: pgResult
        ? `Extracted embedded URL (${pgResult.normalizedUrl}) and evaluated with PhishGuard: ${pgResult.riskLevel}.`
        : 'Decoded non-URL QR text payload locally without executing any actions.',
      indicators: pgResult?.indicators || [],
      findings: [
        { label: 'Raw Payload', value: payload },
        { label: 'Payload Type', value: pgResult ? 'Embedded URL / Domain' : 'Plain Text / Structured Data' },
        ...(pgResult ? pgResult.findings : []),
      ],
      recommendations: pgResult
        ? pgResult.recommendations
        : ['Verify the decoded QR content carefully before acting on phone numbers, Wi-Fi profiles, or payment strings.'],
      limitations: [
        'CyberShield 360 never automatically opens decoded QR URLs.',
        'URL risk assessment uses deterministic PhishGuard heuristics.',
      ],
    });

    pushToast({
      title: 'QR Code Decoded',
      description: pgResult ? `Embedded URL flagged as ${pgResult.riskLevel}` : 'Text payload extracted',
      variant: pgResult?.riskLevel === 'High Risk' ? 'warning' : 'success',
    });
  };

  const handleImageUpload = async (file: File) => {
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Invalid image'));
        el.src = objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      if (!code || !code.data) {
        setError('No readable QR code was detected in the uploaded image.');
        setDecodedText(null);
        setUrlAnalysis(null);
        return;
      }
      await processDecodedPayload(code.data);
    } catch {
      setError('Could not read the uploaded image. Try a clear PNG, JPEG, or WEBP QR image.');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera scanning is not supported in this browser context. Upload a QR image instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        void videoRef.current.play();

        const scanFrame = () => {
          const video = videoRef.current;
          if (!video || !streamRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height);
              if (code && code.data) {
                stopCamera();
                void processDecodedPayload(code.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      }, 100);
    } catch {
      stopCamera();
      setError(
        'Camera permission was denied or no camera device is available. You can safely upload a QR image file instead.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="QR Shield — QR Code Security Inspector"
        subtitle="Safely decode QR code images or camera feeds and inspect embedded URLs with PhishGuard without opening them."
        badge="Local Decoder"
      />

      <NoticeBanner variant="info" title="Quishing (QR Phishing) Defense">
        Attackers place malicious QR stickers over parking meters, posters, and login flyers. QR
        Shield extracts the exact text payload locally and never navigates to decoded URLs.
      </NoticeBanner>

      <div className="grid gap-6 md:grid-cols-2">
        <label className="cs-card flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-slate-300 p-8 text-center transition hover:border-blue-500/50 dark:border-cs-border">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImageUpload(f);
            }}
          />
          <Upload className="mb-3 h-8 w-8 text-blue-500" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Upload QR Code Image
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            PNG, JPG, WEBP decoded locally using jsQR
          </p>
        </label>

        <div className="cs-card flex flex-col items-center justify-center p-6 text-center">
          {!cameraActive ? (
            <>
              <Camera className="mb-3 h-8 w-8 text-cyan-500" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Camera QR Scanner
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Requires explicit browser camera permission
              </p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="cs-btn-secondary mt-4 text-xs"
              >
                <Camera className="h-4 w-4" />
                Start Camera Scan
              </button>
            </>
          ) : (
            <div className="w-full space-y-3">
              <video
                ref={videoRef}
                muted
                playsInline
                className="max-h-56 w-full rounded-lg bg-black object-cover"
              />
              <button type="button" onClick={stopCamera} className="cs-btn-danger text-xs">
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <NoticeBanner variant="warning" title="QR Inspection Notice">
          {error}
        </NoticeBanner>
      )}

      {decodedText !== null && (
        <div className="cs-card space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <QrCode className="h-4 w-4 text-blue-500" />
              Decoded QR Content
            </h3>
            {urlAnalysis && <RiskBadge level={urlAnalysis.riskLevel} />}
          </div>

          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-cyan-300 dark:border-cs-border">
            {decodedText}
          </pre>

          {urlAnalysis ? (
            <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-cs-border">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Normalized URL Analyzed via PhishGuard ({urlAnalysis.riskScore}/100):
              </p>
              <p className="break-all font-mono text-xs text-slate-600 dark:text-slate-300">
                {urlAnalysis.normalizedUrl}
              </p>
              {urlAnalysis.indicators.length > 0 && (
                <div className="space-y-2">
                  {urlAnalysis.indicators.map((ind) => (
                    <div
                      key={ind.id}
                      className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-xs dark:border-cs-border"
                    >
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{ind.label}</p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {ind.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {urlAnalysis.recommendations.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              No HTTP/HTTPS URL or domain was detected in this QR code payload. Review the plain
              content above before taking any action.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
