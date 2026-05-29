export function randomBytes(len: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(len));
}

export function randomHex(len: number): string {
  return Array.from(randomBytes(len))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomInt(max: number): number {
  const bytes = randomBytes(4);
  const val = new DataView(bytes.buffer).getUint32(0);
  return val % max;
}
