import dns from 'node:dns/promises';
import net from 'node:net';

export function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 Loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 Link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

export function isPrivateOrReservedIPv6(ip: string): boolean {
  const normalized = ip.replace(/^\[|\]$/g, '').toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) {
    const mappedV4 = normalized.slice(7);
    if (net.isIPv4(mappedV4)) {
      return isPrivateOrReservedIPv4(mappedV4);
    }
  }
  if (normalized.startsWith('fe80:')) return true; // Link-local
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local fc00::/7
  if (normalized.startsWith('ff')) return true; // Multicast
  if (normalized.startsWith('2001:db8:')) return true; // Documentation
  return false;
}

export function isPrivateOrReservedIP(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '');
  const version = net.isIP(clean);
  if (version === 4) return isPrivateOrReservedIPv4(clean);
  if (version === 6) return isPrivateOrReservedIPv6(clean);
  return true;
}

export async function assertPublicHostname(hostname: string): Promise<void> {
  const cleanHost = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !cleanHost ||
    cleanHost === 'localhost' ||
    cleanHost.endsWith('.local') ||
    cleanHost.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_INTERNAL_HOST');
  }

  const ipType = net.isIP(cleanHost);
  if (ipType !== 0) {
    if (isPrivateOrReservedIP(cleanHost)) {
      throw new Error('BLOCKED_PRIVATE_IP');
    }
    return;
  }

  const addresses = await dns.lookup(cleanHost, { all: true });
  if (!addresses.length) {
    throw new Error('DNS_RESOLUTION_FAILED');
  }
  for (const entry of addresses) {
    if (isPrivateOrReservedIP(entry.address)) {
      throw new Error('BLOCKED_PRIVATE_IP');
    }
  }
}

export function parseJsonBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body) as unknown;
      return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

export function getTimeoutMs(): number {
  const parsed = Number(process.env.API_REQUEST_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed >= 1000 && parsed <= 8500 ? parsed : 8000;
}
