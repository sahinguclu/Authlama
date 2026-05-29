import type { TotpEntry, QrScanResult } from '../types';

export function parseOtpauthUri(uri: string): QrScanResult | null {
  try {
    const url = new URL(uri);
    if (url.protocol !== 'otpauth:') return null;
    if (url.host !== 'totp' && url.host !== 'hotp') return null;

    const label = decodeURIComponent(url.pathname.replace(/^\//, ''));
    const colonIdx = label.indexOf(':');
    let issuer = '';
    let account = '';

    if (colonIdx !== -1) {
      issuer = label.substring(0, colonIdx);
      account = label.substring(colonIdx + 1);
    } else {
      account = label;
    }

    const issuerParam = url.searchParams.get('issuer');
    if (issuerParam) issuer = issuerParam;

    const secret = url.searchParams.get('secret') || '';
    const algorithm = (url.searchParams.get('algorithm') || 'SHA1').toUpperCase();
    const digits = parseInt(url.searchParams.get('digits') || '6', 10) as 6 | 7 | 8;
    const period = parseInt(url.searchParams.get('period') || '30', 10);

    const algoMap: Record<string, TotpEntry['algorithm']> = {
      SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512',
    };

    return {
      raw: uri,
      issuer: issuer || 'Unknown',
      account: account || 'Unknown',
      secret,
      algorithm: algoMap[algorithm] || 'SHA-1',
      digits: [6, 7, 8].includes(digits) ? (digits as 6 | 7 | 8) : 6,
      period: [30, 60].includes(period) ? period : 30,
    };
  } catch {
    return null;
  }
}

export function buildOtpauthUri(entry: TotpEntry): string {
  const label = encodeURIComponent(`${entry.issuer}:${entry.account}`);
  const params = new URLSearchParams({
    secret: entry.secret,
    issuer: entry.issuer,
    algorithm: entry.algorithm.replace('-', ''),
    digits: entry.digits.toString(),
    period: entry.period.toString(),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
