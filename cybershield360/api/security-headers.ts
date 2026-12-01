import type { VercelRequest, VercelResponse } from '@vercel/node';
import { assertPublicHostname, getTimeoutMs, parseJsonBody } from './_lib/network.js';

const SECURITY_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'x-frame-options',
] as const;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 3;

async function fetchWithValidatedRedirects(
  initialUrl: URL,
  method: 'HEAD' | 'GET',
  timeoutMs: number
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHostname(currentUrl.hostname);

    const response = await fetch(currentUrl.toString(), {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'CyberShield360-HeaderInspector/1.0 (+educational-security-check)',
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
      },
    });

    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.get('location');
      if (!location || hop === MAX_REDIRECTS) {
        return { response, finalUrl: currentUrl.toString() };
      }
      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
        throw new Error('UNSUPPORTED_REDIRECT_PROTOCOL');
      }
      currentUrl = nextUrl;
      continue;
    }

    return { response, finalUrl: currentUrl.toString() };
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rawInput =
    req.method === 'POST'
      ? parseJsonBody(req.body).url
      : req.query.url;

  if (typeof rawInput !== 'string' || !rawInput.trim() || rawInput.trim().length > 2048) {
    return res.status(400).json({ error: 'Please provide a valid URL to inspect.', code: 'INVALID_INPUT' });
  }

  const trimmed = rawInput.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalized);
  } catch {
    return res.status(400).json({ error: 'Malformed URL format.', code: 'MALFORMED_URL' });
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return res.status(400).json({
      error: 'Only HTTP and HTTPS protocols are supported for header inspection.',
      code: 'UNSUPPORTED_PROTOCOL',
    });
  }

  try {
    await assertPublicHostname(parsedUrl.hostname);
  } catch (err) {
    const code = err instanceof Error ? err.message : 'HOST_VALIDATION_FAILED';
    const message =
      code === 'BLOCKED_INTERNAL_HOST' || code === 'BLOCKED_PRIVATE_IP'
        ? 'Inspection of private, loopback, or internal network addresses is blocked for security.'
        : 'Unable to resolve the target hostname.';
    return res.status(400).json({ error: message, code });
  }

  const timeoutMs = getTimeoutMs();

  try {
    let { response, finalUrl } = await fetchWithValidatedRedirects(parsedUrl, 'HEAD', timeoutMs);

    // Some servers reject HEAD with 405/501 or omit security headers on HEAD
    if (response.status === 405 || response.status === 501) {
      ({ response, finalUrl } = await fetchWithValidatedRedirects(parsedUrl, 'GET', timeoutMs));
    }

    const headers: Record<string, string> = {};
    for (const headerName of SECURITY_HEADERS) {
      const value = response.headers.get(headerName);
      if (value !== null) {
        headers[headerName] = value;
      }
    }

    const additionalHeaders: Record<string, string> = {};
    for (const extra of [
      'server',
      'x-powered-by',
      'cache-control',
      'cross-origin-opener-policy',
      'cross-origin-resource-policy',
    ]) {
      const val = response.headers.get(extra);
      if (val !== null) {
        additionalHeaders[extra] = val;
      }
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      requestedUrl: parsedUrl.toString(),
      finalUrl,
      statusCode: response.status,
      statusText: response.statusText,
      checkedAt: new Date().toISOString(),
      headers,
      additionalHeaders,
    });
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'BLOCKED_INTERNAL_HOST' || code === 'BLOCKED_PRIVATE_IP') {
      return res.status(400).json({
        error: 'Redirect to a private, loopback, or internal network address was blocked for security.',
        code,
      });
    }
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return res.status(502).json({
      error: isTimeout
        ? 'The target website did not respond within the timeout window.'
        : 'Could not connect to the target website. It may be offline, blocking automated requests, or unreachable.',
      code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
    });
  }
}
