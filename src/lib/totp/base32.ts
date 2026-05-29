const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Decode(input: string): Uint8Array {
  let cleaned = input.toUpperCase().replace(/=+$/, '').replace(/[\s-]/g, '');
  if (cleaned.length === 0) return new Uint8Array(0);

  const bits: number[] = [];
  for (const char of cleaned) {
    const val = BASE32_ALPHABET.indexOf(char);
    if (val === -1) continue;
    for (let i = 4; i >= 0; i--) bits.push((val >> i) & 1);
  }

  const byteCount = Math.floor(bits.length / 8);
  const bytes = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    bytes[i] = byte;
  }
  return bytes;
}

export function base32Encode(data: Uint8Array): string {
  const bits: number[] = [];
  for (const byte of data) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  }

  let result = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    let val = 0;
    for (let j = 0; j < 5; j++) val = (val << 1) | bits[i + j];
    result += BASE32_ALPHABET[val];
  }
  return result;
}

export function generateSecret(bytes = 32): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return base32Encode(buf);
}
