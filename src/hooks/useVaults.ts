import { useState, useCallback } from 'react';
import type { TotpEntry } from '../lib/types';
import { encryptVault, decryptVault } from '../lib/storage/vaultStorage';
import type { VaultData } from '../lib/storage/vaultStorage';

export function useVaults() {
  const [error, setError] = useState<string | null>(null);

  const encrypt = useCallback(
    async (name: string, password: string, entries: TotpEntry[]): Promise<string | null> => {
      setError(null);
      try {
        return await encryptVault(name, password, entries);
      } catch (err: any) {
        setError(err.message || 'Encryption failed');
        return null;
      }
    },
    []
  );

  const decrypt = useCallback(
    async (blob: string, password: string): Promise<VaultData | null> => {
      setError(null);
      try {
        return await decryptVault(blob, password);
      } catch (err: any) {
        setError(err.message || 'Decryption failed');
        return null;
      }
    },
    []
  );

  return { encrypt, decrypt, error, clearError: () => setError(null) };
}
