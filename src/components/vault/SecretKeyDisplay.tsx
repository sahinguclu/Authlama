import React, { useState } from 'react';
import { Button } from '../ui/Button';

interface SecretKeyDisplayProps {
  secretKey: string;
  onDone: () => void;
}

export function SecretKeyDisplay({ secretKey, onDone }: SecretKeyDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(secretKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([secretKey], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'secret.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formattedKey = secretKey.match(/.{1,8}/g)?.join(' ') ?? secretKey;

  return (
    <div className="space-y-4">
      <div className="p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-lg">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h4 className="font-semibold text-amber-700 dark:text-amber-400 mb-1">Save Your Secret Key</h4>
            <p className="text-sm text-amber-600 dark:text-amber-300/80">
              Download as secret.txt or copy it somewhere safe. You will need this key and your password to unlock.
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <p className="font-mono text-sm text-brand dark:text-brand/80 break-all leading-relaxed select-all">
          {formattedKey}
        </p>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1" onClick={handleDownload}>💾 Download secret.txt</Button>
        <Button variant="secondary" className="flex-1" onClick={handleCopy}>{copied ? '✓ Copied!' : '📋 Copy Key'}</Button>
      </div>

      <Button variant="primary" className="w-full" onClick={onDone}>I've Saved My Key</Button>
    </div>
  );
}
