import { base32Decode } from './base32';

export async function generateHotp(
  secret: Uint8Array,
  counter: number,
  digits: number = 6,
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512' = 'SHA-1'
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    secret,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  );

  const counterBuf = new ArrayBuffer(8);
  const counterView = new DataView(counterBuf);
  counterView.setUint32(4, counter, false);

  const hmacResult = await crypto.subtle.sign('HMAC', key, counterBuf);
  const hmac = new Uint8Array(hmacResult);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = Math.pow(10, digits);
  const otp = binary % mod;

  return otp.toString().padStart(digits, '0');
}

export interface TotpParams {
  secret: string;
  algorithm?: 'SHA-1' | 'SHA-256' | 'SHA-512';
  digits?: 6 | 7 | 8;
  period?: number;
}

export async function generateTotp(params: TotpParams): Promise<{
  code: string;
  remainingSeconds: number;
}> {
  const { secret, algorithm = 'SHA-1', digits = 6, period = 30 } = params;

  const secretBytes = base32Decode(secret);
  const now = Math.floor(Date.now() / 1000);
  const counter = Math.floor(now / period);
  const nextTick = (counter + 1) * period;
  const remainingSeconds = nextTick - now;

  const code = await generateHotp(secretBytes, counter, digits, algorithm);

  return { code, remainingSeconds };
}

export async function generateTotpAt(
  params: TotpParams,
  timestamp: number
): Promise<string> {
  const { secret, algorithm = 'SHA-1', digits = 6, period = 30 } = params;

  const secretBytes = base32Decode(secret);
  const counter = Math.floor(timestamp / period);

  return generateHotp(secretBytes, counter, digits, algorithm);
}

export async function validateTotp(
  params: TotpParams,
  code: string,
  window: number = 1
): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);

  for (let offset = -window; offset <= window; offset++) {
    const testTime = now + offset * (params.period ?? 30);
    const expected = await generateTotpAt(params, testTime);
    if (expected === code) return true;
  }

  return false;
}

export { base32Decode };
