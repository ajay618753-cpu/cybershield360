import type { VercelRequest, VercelResponse } from '@vercel/node';
import net from 'node:net';
import { getTimeoutMs, isPrivateOrReservedIP, parseJsonBody } from './_lib/network.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rawIp =
    req.method === 'POST'
      ? parseJsonBody(req.body).ip
      : req.query.ip;

  if (typeof rawIp !== 'string' || !rawIp.trim()) {
    return res.status(400).json({ error: 'Please provide an IPv4 or IPv6 address.', code: 'INVALID_INPUT' });
  }

  const ip = rawIp.trim();
  const version = net.isIP(ip);
  if (version === 0) {
    return res.status(400).json({ error: 'Invalid IPv4 or IPv6 address format.', code: 'INVALID_IP' });
  }

  if (isPrivateOrReservedIP(ip)) {
    return res.status(200).json({
      ip,
      version: version === 4 ? 'IPv4' : 'IPv6',
      isPrivateOrReserved: true,
      classification: 'Private / Reserved / Non-Routable Range',
      country: null,
      region: null,
      city: null,
      isp: null,
      asn: null,
      organization: null,
      timezone: null,
      provider: 'Local RFC / IANA Range Check',
      checkedAt: new Date().toISOString(),
      notice:
        'This address falls within a private, loopback, link-local, documentation, or reserved IP range and has no public geolocation or ISP registration.',
    });
  }

  const timeoutMs = getTimeoutMs();

  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    const data = (await response.json()) as {
      success?: boolean;
      message?: string;
      ip?: string;
      type?: string;
      country?: string;
      country_code?: string;
      region?: string;
      city?: string;
      connection?: {
        asn?: number;
        org?: string;
        isp?: string;
        domain?: string;
      };
      timezone?: {
        id?: string;
        utc?: string;
      };
    };

    if (data.success === false) {
      return res.status(502).json({
        error: data.message || 'Public IP intelligence provider could not resolve this address.',
        code: 'PROVIDER_REJECTED',
      });
    }

    return res.status(200).json({
      ip: data.ip || ip,
      version: version === 4 ? 'IPv4' : 'IPv6',
      isPrivateOrReserved: false,
      classification: 'Public Routable Address',
      country: data.country || null,
      countryCode: data.country_code || null,
      region: data.region || null,
      city: data.city || null,
      isp: data.connection?.isp || null,
      asn: data.connection?.asn ? `AS${data.connection.asn}` : null,
      organization: data.connection?.org || null,
      domain: data.connection?.domain || null,
      timezone: data.timezone?.id ? `${data.timezone.id} (${data.timezone.utc || ''})`.trim() : null,
      provider: 'ipwho.is Public GeoIP Lookup',
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return res.status(502).json({
      error: isTimeout
        ? 'IP lookup provider timed out.'
        : 'Unable to reach public IP lookup provider right now.',
      code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
    });
  }
}
