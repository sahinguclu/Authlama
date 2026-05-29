import { useState, useEffect, useCallback, useRef } from 'react';
import type { TotpEntry } from '../lib/types';
import { generateTotp } from '../lib/totp/totp';
import * as sessionStore from '../lib/storage/sessionStorage';

interface TotpCodeState {
  entryId: string;
  code: string;
  remainingSeconds: number;
}

export function useSessionCodes() {
  const [entries, setEntries] = useState<TotpEntry[]>(() => sessionStore.loadSession());
  const [codes, setCodes] = useState<Map<string, TotpCodeState>>(new Map());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshCodes = useCallback(async () => {
    if (entries.length === 0) {
      setCodes(new Map());
      return;
    }

    const newCodes = new Map<string, TotpCodeState>();
    for (const entry of entries) {
      try {
        const { code, remainingSeconds } = await generateTotp({
          secret: entry.secret,
          algorithm: entry.algorithm,
          digits: entry.digits,
          period: entry.period,
        });
        newCodes.set(entry.id, { entryId: entry.id, code, remainingSeconds });
      } catch {
        newCodes.set(entry.id, { entryId: entry.id, code: 'ERROR', remainingSeconds: 0 });
      }
    }
    setCodes(newCodes);
  }, [entries]);

  useEffect(() => {
    refreshCodes();
    intervalRef.current = setInterval(refreshCodes, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [refreshCodes]);

  const addEntry = useCallback((entry: TotpEntry) => {
    const updated = sessionStore.addEntry(entry);
    setEntries([...updated]);
  }, []);

  const removeEntry = useCallback((id: string) => {
    const updated = sessionStore.removeEntry(id);
    setEntries([...updated]);
  }, []);

  const clearAll = useCallback(() => {
    sessionStore.clearSession();
    setEntries([]);
    setCodes(new Map());
  }, []);

  const replaceEntries = useCallback((newEntries: TotpEntry[]) => {
    sessionStore.saveSession(newEntries);
    setEntries([...newEntries]);
  }, []);

  return { entries, codes, addEntry, removeEntry, clearAll, replaceEntries, refreshCodes };
}
