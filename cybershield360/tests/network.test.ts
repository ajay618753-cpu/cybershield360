import { describe, expect, it } from 'vitest';
import {
  isPrivateOrReservedIP,
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
} from '../api/_lib/network';

describe('Serverless SSRF & IP Range Guards', () => {
  it('identifies private, loopback, and reserved IPv4 addresses', () => {
    expect(isPrivateOrReservedIPv4('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('10.0.0.5')).toBe(true);
    expect(isPrivateOrReservedIPv4('172.16.4.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('192.168.1.1')).toBe(true);
    expect(isPrivateOrReservedIPv4('169.254.169.254')).toBe(true);
    expect(isPrivateOrReservedIPv4('1.1.1.1')).toBe(false);
    expect(isPrivateOrReservedIPv4('8.8.8.8')).toBe(false);
  });

  it('identifies private/loopback IPv6 addresses including bracketed URL host literals', () => {
    expect(isPrivateOrReservedIPv6('::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('[::1]')).toBe(true);
    expect(isPrivateOrReservedIPv6('fe80::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('[fe80::1]')).toBe(true);
    expect(isPrivateOrReservedIPv6('fd12:3456::1')).toBe(true);
    expect(isPrivateOrReservedIPv6('2606:4700:4700::1111')).toBe(false);
    expect(isPrivateOrReservedIP('[::1]')).toBe(true);
  });

  it('rejects invalid IP strings safely', () => {
    expect(isPrivateOrReservedIP('not-an-ip')).toBe(true);
  });
});
