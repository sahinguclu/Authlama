import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { SecretKeyDisplay } from './SecretKeyDisplay';
import type { TotpEntry } from '../../lib/types';

interface VaultSaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: TotpEntry[];
  onSave: (name: string, password: string) => Promise<string | null>;
}

type Step = 'form' | 'result';

export function VaultSaveModal({ isOpen, onClose, entries, onSave }: VaultSaveModalProps) {
  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [secretKey, setSecretKey] = useState<string | null>(null);

  const handleClose = () => {
    setStep('form');
    setName('');
    setPassword('');
    setConfirmPassword('');
    setErrors({});
    setSecretKey(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = 'Required';
    if (!password) newErrors.password = 'Required';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    const blob = await onSave(name.trim(), password);
    setLoading(false);

    if (blob) {
      setSecretKey(blob);
      setStep('result');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Save Codes as Key">
      {step === 'form' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Encrypt your {entries.length} code{entries.length !== 1 ? 's' : ''} with AES-256-GCM.
            You'll get an encrypted key — download it as <strong className="text-gray-900 dark:text-white">secret.txt</strong>.
            You'll need this file + your password to unlock later.
          </p>

          <Input
            label="Key Name"
            placeholder="e.g. My Work Accounts"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Input label="Password" type="password" placeholder="Enter a password to encrypt with" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <Input label="Confirm Password" type="password" placeholder="Re-enter your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={errors.confirmPassword} />

          <div className="p-3 bg-gray-100 dark:bg-gray-800/50 rounded-lg text-xs text-gray-500 dark:text-gray-400">
            <p><strong className="text-gray-700 dark:text-gray-300">How it works:</strong></p>
            <ol className="list-decimal list-inside mt-1 space-y-0.5">
              <li>Your codes + name are encrypted into a single random-looking string</li>
              <li>Save this string as secret.txt — it IS your encrypted key</li>
              <li>To unlock later: upload the file + enter your password</li>
            </ol>
          </div>

          <Button type="submit" variant="primary" className="w-full" loading={loading}>
            Encrypt & Generate Key
          </Button>
        </form>
      )}

      {step === 'result' && secretKey && (
        <SecretKeyDisplay secretKey={secretKey} onDone={handleClose} />
      )}
    </Modal>
  );
}
