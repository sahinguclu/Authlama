export interface TotpEntry {
  id: string;
  issuer: string;
  account: string;
  secret: string;
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512';
  digits: 6 | 7 | 8;
  period: number;
}

export interface QrScanResult {
  raw: string;
  issuer: string;
  account: string;
  secret: string;
  algorithm: TotpEntry['algorithm'];
  digits: TotpEntry['digits'];
  period: number;
}
