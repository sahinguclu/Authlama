import React from 'react';
import type { TotpEntry } from '../../lib/types';
import { TotpCodeCard } from './TotpCodeCard';

interface TotpListProps {
  entries: TotpEntry[];
  codes: Map<string, { entryId: string; code: string; remainingSeconds: number }>;
  onDelete: (id: string) => void;
}

export function TotpList({ entries, codes, onDelete }: TotpListProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">🔐</div>
        <h3 className="text-lg font-medium text-gray-400 dark:text-gray-500 mb-2">No codes yet</h3>
        <p className="text-sm text-gray-400 dark:text-gray-600">Add a TOTP code by scanning a QR code or entering manually.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2">
      {entries.map((entry) => {
        const codeState = codes.get(entry.id);
        return (
          <TotpCodeCard
            key={entry.id}
            issuer={entry.issuer}
            account={entry.account}
            code={codeState?.code || '------'}
            remainingSeconds={codeState?.remainingSeconds || 0}
            period={entry.period}
            onDelete={() => onDelete(entry.id)}
          />
        );
      })}
    </div>
  );
}
