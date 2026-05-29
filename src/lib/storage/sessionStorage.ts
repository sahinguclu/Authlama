import type { TotpEntry } from '../types';

const SESSION_KEY = 'authlama-session';

export function loadSession(): TotpEntry[] {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as TotpEntry[];
  } catch {
    return [];
  }
}

export function saveSession(entries: TotpEntry[]): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(entries));
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function addEntry(entry: TotpEntry): TotpEntry[] {
  const entries = loadSession();
  entries.push(entry);
  saveSession(entries);
  return entries;
}

export function removeEntry(id: string): TotpEntry[] {
  const entries = loadSession().filter((e) => e.id !== id);
  saveSession(entries);
  return entries;
}

