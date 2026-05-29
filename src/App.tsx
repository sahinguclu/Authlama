import React, { useState, useCallback, useRef } from 'react';
import { TotpList } from './components/totp/TotpList';
import { AddTotpModal } from './components/totp/AddTotpModal';
import { VaultSaveModal } from './components/vault/VaultSaveModal';
import { VaultOpenModal } from './components/vault/VaultOpenModal';
import { SecretKeyDisplay } from './components/vault/SecretKeyDisplay';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { useSessionCodes } from './hooks/useSessionCodes';
import { useVaults } from './hooks/useVaults';
import { useTheme } from './hooks/useTheme';

type ModalView = { type: 'add-totp' } | { type: 'save-vault' } | { type: 'load-key' };
type ViewState =
  | { type: 'home' }
  | ModalView
  | { type: 'vault-open'; vaultName: string }
  | { type: 'show-key'; vaultName: string; secretKey: string };

export default function App() {
  const [view, setView] = useState<ViewState>({ type: 'home' });
  const previousViewRef = useRef<ViewState>({ type: 'home' });
  const { theme, toggle: toggleTheme } = useTheme();

  const { entries, codes, addEntry, removeEntry, clearAll, replaceEntries } = useSessionCodes();
  const { encrypt, decrypt, error, clearError } = useVaults();

  const openModal = useCallback((modal: ModalView) => {
    previousViewRef.current = view;
    setView(modal);
  }, [view]);

  const closeModal = useCallback(() => {
    setView(previousViewRef.current);
  }, []);

  const handleSaveVault = useCallback(
    async (name: string, password: string): Promise<string | null> => {
      return await encrypt(name, password, entries);
    },
    [encrypt, entries]
  );

  const handleLoadVault = useCallback(
    async (blob: string, password: string) => {
      const data = await decrypt(blob, password);
      if (data) {
        replaceEntries(data.entries);
        setView({ type: 'vault-open', vaultName: data.name });
      }
      return data;
    },
    [decrypt, replaceEntries]
  );

  const handleReSave = useCallback(
    async (vaultName: string, password: string) => {
      const blob = await encrypt(vaultName, password, entries);
      if (blob) {
        setView({ type: 'show-key', vaultName, secretKey: blob });
      }
    },
    [encrypt, entries]
  );

  const handleLock = useCallback(() => {
    clearAll();
    setView({ type: 'home' });
  }, [clearAll]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity" onClick={(e) => { e.preventDefault(); handleLock(); }}>
            <img src="/Authlama.png" alt="Authlama" className="w-8 h-8 rounded-lg" />
            <div>
              <h1 className="text-xl font-bold">Authlama</h1>
              <p className="text-xs text-gray-500 dark:text-gray-500">Encrypted TOTP Manager</p>
            </div>
          </a>
          <div className="flex items-center gap-2">
            {view.type === 'vault-open' && (
              <span className="text-xs text-brand dark:text-brand/80 bg-brand/10 dark:bg-brand/10 px-3 py-1 rounded-full border border-brand/30 dark:border-brand/30">
                {view.vaultName}
              </span>
            )}
            {view.type === 'vault-open' && (
              <Button variant="ghost" onClick={handleLock}>Lock</Button>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg flex items-center justify-between">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <button onClick={clearError} className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 ml-4">&times;</button>
          </div>
        )}

        {view.type === 'show-key' && (
          <div className="max-w-md mx-auto space-y-4">
            <div className="text-center">
              <h2 className="text-xl font-bold">Key Updated</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                "{view.vaultName}" has been re-encrypted. Your old key no longer works.
              </p>
            </div>
            <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg">
              <div className="flex items-start gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h4 className="font-semibold text-red-600 dark:text-red-400 mb-1">New Secret Key</h4>
                  <p className="text-sm text-red-500 dark:text-red-300/80">
                    Save this new key. The old one is now invalid.
                  </p>
                </div>
              </div>
            </div>
            <SecretKeyDisplay secretKey={view.secretKey} onDone={handleLock} />
          </div>
        )}

        {(view.type === 'home' || view.type === 'vault-open') && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2">
                <Button variant="primary" onClick={() => openModal({ type: 'add-totp' })}>
                  + Add Code
                </Button>
                {entries.length > 0 && (
                  <Button variant="secondary" onClick={() => openModal({ type: 'save-vault' })}>
                    🔒 Save Key
                  </Button>
                )}
                <Button variant="secondary" onClick={() => openModal({ type: 'load-key' })}>
                  🔓 Load Key
                </Button>
                {view.type === 'vault-open' && (
                  <ReSaveModal vaultName={view.vaultName} onReSave={handleReSave} />
                )}
              </div>

              {entries.length > 0 && (
                <span className="text-sm text-gray-500 dark:text-gray-500">
                  {entries.length} code{entries.length !== 1 ? 's' : ''}
                  {view.type !== 'vault-open' && (
                    <span className="text-gray-400 dark:text-gray-600 ml-1">(session only)</span>
                  )}
                </span>
              )}
            </div>

            <TotpList entries={entries} codes={codes} onDelete={removeEntry} />
          </>
        )}
      </main>

      <footer className="border-t border-gray-200 dark:border-gray-800 py-4">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-center gap-4 text-xs text-gray-400 dark:text-gray-600">
          <span>Made by <a href="https://github.com/sahinguclu" target="_blank" rel="noopener noreferrer" className="hover:text-gray-600 dark:hover:text-gray-400 underline underline-offset-2 transition-colors">Şahin Güçlü</a> with ❤️</span>
          <span>·</span>
          <a href="https://github.com/sahinguclu/Authlama" target="_blank" rel="noopener noreferrer" className="hover:text-gray-600 dark:hover:text-gray-400 underline underline-offset-2 transition-colors">Source Code</a>
          <span>·</span>
          <span>All encryption happens in your browser. Nothing is ever sent to a server.</span>
        </div>
      </footer>

      <AddTotpModal isOpen={view.type === 'add-totp'} onClose={closeModal} onAdd={(entry) => { addEntry(entry); closeModal(); }} />
      <VaultSaveModal isOpen={view.type === 'save-vault'} onClose={closeModal} entries={entries} onSave={handleSaveVault} />
      <VaultOpenModal isOpen={view.type === 'load-key'} onClose={closeModal} onOpen={handleLoadVault} />
    </div>
  );
}

function ReSaveModal({ vaultName, onReSave }: { vaultName: string; onReSave: (vaultName: string, password: string) => Promise<void> }) {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onReSave(vaultName, password);
      setIsOpen(false);
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Re-save failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>✏️ Re-save</Button>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">Re-save Key</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Enter your password to re-encrypt "{vaultName}". You'll get a new key — the old one will stop working.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Password" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
              {error && <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg"><p className="text-sm text-red-600 dark:text-red-400">{error}</p></div>}
              <div className="flex gap-3">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => { setIsOpen(false); setPassword(''); setError(''); }}>Cancel</Button>
                <Button type="submit" variant="primary" className="flex-1" loading={loading}>Re-encrypt</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

