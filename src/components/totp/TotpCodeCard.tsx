import React, { useState } from 'react';

interface TotpCodeProps {
  issuer: string;
  account: string;
  code: string;
  remainingSeconds: number;
  period: number;
  onDelete: () => void;
}

export function TotpCodeCard({ issuer, account, code, remainingSeconds, period, onDelete }: TotpCodeProps) {
  const [confirming, setConfirming] = useState(false);
  const progress = (remainingSeconds / period) * 100;
  const isExpiring = remainingSeconds <= 5;

  const handleDelete = () => {
    if (confirming) {
      onDelete();
      setConfirming(false);
    } else {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
    }
  };

  return (
    <div className="glass-card p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors group">
      <div className="flex items-center justify-between mb-3">
        <div className="min-w-0">
          <h3 className="font-medium text-gray-900 dark:text-white truncate">{issuer}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{account}</p>
        </div>
        <button
          onClick={handleDelete}
          className={`text-sm px-3 py-1 rounded-md transition-all ${
            confirming
              ? 'bg-red-50 dark:bg-red-600/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
              : 'text-gray-400 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-600/10'
          }`}
        >
          {confirming ? 'Confirm' : '\u2715'}
        </button>
      </div>

      <div className="flex items-center gap-4">
        <span className={`code-digit ${isExpiring ? 'text-red-500 dark:text-red-400' : 'text-brand dark:text-brand/80'}`}>
          {code.slice(0, 3)} {code.slice(3)}
        </span>
      </div>

      <div className="mt-3 h-1 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${
            isExpiring ? 'bg-red-500' : 'bg-brand'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-gray-400 dark:text-gray-500">
        <span>Next code in</span>
        <span className={isExpiring ? 'text-red-500 dark:text-red-400 font-medium' : ''}>{remainingSeconds}s</span>
      </div>
    </div>
  );
}
