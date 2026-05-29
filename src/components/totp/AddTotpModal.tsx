import React, { useState, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { parseOtpauthUri } from '../../lib/totp/uri';
import { generateSecret } from '../../lib/totp/base32';
import type { TotpEntry } from '../../lib/types';

interface AddTotpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (entry: TotpEntry) => void;
}

export function AddTotpModal({ isOpen, onClose, onAdd }: AddTotpModalProps) {
  const [mode, setMode] = useState<'choose' | 'manual' | 'scan'>('choose');
  const [error, setError] = useState('');

  const handleClose = () => {
    setMode('choose');
    setError('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add TOTP Code">
      {mode === 'choose' && (
        <div className="space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Add a two-factor authentication code from any service that supports standard TOTP.
          </p>
          <Button variant="secondary" className="w-full" onClick={() => setMode('scan')}>📷 Scan QR Code</Button>
          <Button variant="secondary" className="w-full" onClick={() => setMode('manual')}>✏️ Enter Manually</Button>
        </div>
      )}

      {mode === 'scan' && (
        <QrScannerView onScan={(entry) => { onAdd(entry); handleClose(); }} onBack={() => setMode('choose')} onError={setError} />
      )}

      {mode === 'manual' && (
        <ManualEntryForm onSubmit={(entry) => { onAdd(entry); handleClose(); }} onBack={() => setMode('choose')} />
      )}

      {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400 text-center">{error}</p>}
    </Modal>
  );
}

function QrScannerView({ onScan, onBack, onError }: { onScan: (entry: TotpEntry) => void; onBack: () => void; onError: (msg: string) => void }) {
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannedRef = useRef(false);

  const startScan = useCallback(async () => {
    setScanning(true);
    scannedRef.current = false;
    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (scannedRef.current) return;
          const result = parseOtpauthUri(decodedText);
          if (result) {
            scannedRef.current = true;
            const entry: TotpEntry = { id: crypto.randomUUID(), issuer: result.issuer, account: result.account, secret: result.secret, algorithm: result.algorithm, digits: result.digits, period: result.period };
            scanner.stop().catch(() => {});
            onScan(entry);
          } else {
            onError('Invalid QR code. Make sure it is an authenticator QR code.');
          }
        },
        () => {}
      );
    } catch (err: any) {
      setScanning(false);
      if (err.message?.includes('NotAllowedError') || err.message?.includes('Permission')) {
        onError('Camera permission denied. Please allow camera access.');
      } else {
        onError('Failed to start camera: ' + (err.message || 'Unknown error'));
      }
    }
  }, [onScan, onError]);

  const stopScan = useCallback(async () => {
    if (scannerRef.current) { try { await scannerRef.current.stop(); } catch {} scannerRef.current = null; }
    setScanning(false);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={onBack} className="btn-ghost text-sm">&larr; Back</button>
        <span className="text-sm text-gray-500 dark:text-gray-400">Scan QR Code</span>
      </div>
      <div id="qr-reader" className="w-full max-w-sm mx-auto rounded-lg overflow-hidden" />
      {!scanning && <Button variant="primary" className="w-full" onClick={startScan}>Start Camera</Button>}
      {scanning && <Button variant="secondary" className="w-full" onClick={stopScan}>Stop Camera</Button>}
    </div>
  );
}

function ManualEntryForm({ onSubmit, onBack }: { onSubmit: (entry: TotpEntry) => void; onBack: () => void }) {
  const [issuer, setIssuer] = useState('');
  const [account, setAccount] = useState('');
  const [secret, setSecret] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!issuer.trim()) newErrors.issuer = 'Required';
    if (!account.trim()) newErrors.account = 'Required';
    if (!secret.trim()) newErrors.secret = 'Required';
    else if (!/^[A-Za-z2-7]+=*$/.test(secret.replace(/\s/g, ''))) newErrors.secret = 'Invalid Base32 secret';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    const entry: TotpEntry = { id: crypto.randomUUID(), issuer: issuer.trim(), account: account.trim(), secret: secret.replace(/\s/g, '').toUpperCase(), algorithm: 'SHA-1', digits: 6, period: 30 };
    onSubmit(entry);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <button type="button" onClick={onBack} className="btn-ghost text-sm">&larr; Back</button>
        <span className="text-sm text-gray-500 dark:text-gray-400">Manual Entry</span>
      </div>
      <Input label="Issuer" placeholder="e.g. My Bank, Email" value={issuer} onChange={(e) => setIssuer(e.target.value)} error={errors.issuer} />
      <Input label="Account" placeholder="e.g. user@gmail.com" value={account} onChange={(e) => setAccount(e.target.value)} error={errors.account} />
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Secret Key (Base32)</label>
        <div className="flex gap-2">
          <input className={`glass-input flex-1 font-mono ${errors.secret ? '!border-red-500' : ''}`} placeholder="JBSWY3DPEHPK3PXP" value={secret} onChange={(e) => setSecret(e.target.value)} />
          <Button type="button" variant="secondary" onClick={() => setSecret(generateSecret())}>Generate</Button>
        </div>
        {errors.secret && <p className="text-sm text-red-600 dark:text-red-400">{errors.secret}</p>}
      </div>
      <Button type="submit" variant="primary" className="w-full">Add Code</Button>
    </form>
  );
}
