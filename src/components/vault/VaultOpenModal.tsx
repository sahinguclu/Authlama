import React, { useState, useRef } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { VaultData } from '../../lib/storage/vaultStorage';

interface VaultOpenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: (blob: string, password: string) => Promise<VaultData | null>;
}

export function VaultOpenModal({ isOpen, onClose, onOpen }: VaultOpenModalProps) {
  const [secretKey, setSecretKey] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setSecretKey('');
    setPassword('');
    setError('');
    setFileName(null);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setSecretKey((reader.result as string).trim());
    reader.onerror = () => setError('Failed to read file');
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const blob = secretKey.trim();
    if (!blob) { setError('Please paste your key or upload your secret.txt file'); return; }
    if (!password) { setError('Password is required'); return; }
    setLoading(true);
    const result = await onOpen(blob, password);
    setLoading(false);
    if (!result) setError('Incorrect password or invalid key');
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Load Key">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Paste your encrypted key or upload your <strong>secret.txt</strong> file, then enter your password.
        </p>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Secret Key</label>
          <textarea
            className="glass-input font-mono text-xs h-28 resize-none break-all"
            placeholder="Paste your encrypted key here, or upload a file below..."
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".txt,.text,text/plain" onChange={handleFileUpload} className="hidden" />
          <Button type="button" variant="secondary" className="flex-1" onClick={() => fileInputRef.current?.click()}>
            📁 Upload secret.txt
          </Button>
          {fileName && <span className="text-xs text-brand dark:text-brand/80 truncate max-w-[150px]">✓ {fileName}</span>}
        </div>

        <Input label="Password" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <Button type="submit" variant="primary" className="w-full" loading={loading}>🔓 Unlock</Button>
      </form>
    </Modal>
  );
}
