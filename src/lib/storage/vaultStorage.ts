import type { TotpEntry } from '../types';
import { deriveKey, bufferToBase64, base64ToBuffer } from '../crypto/keyDerivation';
import { encrypt } from '../crypto/encryption';

const CURRENT_VERSION = 1;

export interface VaultData {
  name: string;
  entries: TotpEntry[];
}

export async function encryptVault(
  name: string,
  password: string,
  entries: TotpEntry[]
): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const aesKey = await deriveKey(password, salt);

  const plaintext = JSON.stringify({ name, entries } satisfies VaultData);
  const { iv, ciphertext } = await encrypt(aesKey, plaintext);

  const ivBytes = base64ToBuffer(iv);
  const ctBytes = base64ToBuffer(ciphertext);

  const packed = new Uint8Array(1 + 16 + 12 + ctBytes.length);
  packed[0] = CURRENT_VERSION;
  packed.set(salt, 1);
  packed.set(ivBytes, 1 + 16);
  packed.set(ctBytes, 1 + 16 + 12);

  return bufferToBase64(packed);
}

export async function decryptVault(
  blob: string,
  password: string
): Promise<VaultData> {
  const packed = base64ToBuffer(blob.trim());

  if (packed.length < 1 + 16 + 12 + 16) {
    throw new Error('Invalid secret key — file appears corrupted or too short');
  }

  const version = packed[0];
  if (version !== CURRENT_VERSION) {
    throw new Error(`Unknown vault version (${version}).`);
  }

  const salt = packed.slice(1, 17);
  const ivBytes = packed.slice(17, 29);
  const ctBytes = packed.slice(29);

  const aesKey = await deriveKey(password, salt);

  const ivBase64 = bufferToBase64(ivBytes);
  const ctBase64 = bufferToBase64(ctBytes);

  let plaintext: string;
  try {
    const { decrypt } = await import('../crypto/encryption');
    plaintext = await decrypt(aesKey, ivBase64, ctBase64);
  } catch {
    throw new Error('Incorrect password or corrupted secret key');
  }

  let data: VaultData;
  try {
    data = JSON.parse(plaintext);
  } catch {
    throw new Error('Decryption succeeded but data is malformed');
  }

  if (!data.name || !Array.isArray(data.entries)) {
    throw new Error('Invalid vault data');
  }

  return data;
}

