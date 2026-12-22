'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { Choices, Leaf, Spread } from '@/components/tools/spread';
import { decryptAesGcm, encryptAesGcm, isAesGcmMessage } from '../utils/aes-gcm';
import { LEGACY_ALGORITHMS, type LegacyAlgorithm } from '../utils/legacy-algorithms';

const ENCRYPT_FORMATS = [
    { value: 'aes', label: 'AES-256-GCM (recommended)' },
    { value: 'pgp', label: 'OpenPGP password message (GnuPG compatible)' },
] as const;

type EncryptFormat = (typeof ENCRYPT_FORMATS)[number]['value'];

const MODES = [
    { value: 'encrypt', label: 'Encrypt' },
    { value: 'decrypt', label: 'Decrypt' },
] as const;

const detectFormat = (message: string): EncryptFormat | 'legacy' => {
    if (message.trim().startsWith('-----BEGIN PGP MESSAGE-----')) return 'pgp';
    return isAesGcmMessage(message) ? 'aes' : 'legacy';
};

export function SymmetricPanel({ kinds }: { kinds: ReactNode }) {
    const [symMode, setSymMode] = useState<'encrypt' | 'decrypt'>('encrypt');
    const [encryptFormat, setEncryptFormat] = useState<EncryptFormat>('aes');
    const [legacyAlgorithm, setLegacyAlgorithm] = useState<LegacyAlgorithm>('AES');
    const [symInput, setSymInput] = useState('');
    const [symOutput, setSymOutput] = useState('');
    const [symKey, setSymKey] = useState('');
    const [rc4Drop, setRc4Drop] = useState(768);
    const [isSymLoading, setIsSymLoading] = useState(false);
    const [showSymKey, setShowSymKey] = useState(false);

    const inputFormat = detectFormat(symInput);
    const isLegacyInput = symMode === 'decrypt' && symInput.trim() !== '' && inputFormat === 'legacy';

    const run = async () => {
        if (symMode === 'encrypt') {
            if (encryptFormat === 'aes') return encryptAesGcm(symInput, symKey);
            const { encryptWithPassword } = await import('../utils/openpgp-utils');
            return encryptWithPassword(symInput, symKey);
        }
        if (inputFormat === 'aes') return decryptAesGcm(symInput, symKey);
        if (inputFormat === 'pgp') {
            const { decryptWithPassword } = await import('../utils/openpgp-utils');
            return decryptWithPassword(symInput.trim(), symKey);
        }
        const { decryptLegacy } = await import('../utils/legacy-decrypt');
        return decryptLegacy(symInput, legacyAlgorithm, symKey, rc4Drop);
    };

    const handleSymmetricProcess = async () => {
        if (!symInput.trim()) return toast.error('Please enter text to process');
        if (!symKey) return toast.error('Please enter a secret key');

        setIsSymLoading(true);
        try {
            setSymOutput(await run());
            toast.success(symMode === 'encrypt' ? 'Encrypted' : 'Decrypted');
        } catch {
            setSymOutput('');
            toast.error(
                symMode === 'encrypt' ? 'Encryption failed.' : 'Decryption failed. Wrong passphrase or damaged text.',
            );
        } finally {
            setIsSymLoading(false);
        }
    };

    return (
        <Spread
            toolbar={
                <>
                    {kinds}
                    <Choices
                        legend="Encrypt or decrypt"
                        name="cipher-mode"
                        value={symMode}
                        options={MODES}
                        onChange={(mode) => {
                            setSymMode(mode);
                            setSymOutput('');
                        }}
                    />
                </>
            }
        >
            <Leaf title={symMode === 'encrypt' ? 'Your message' : 'Encrypted text'} htmlFor="cipher-input">
                <textarea
                    id="cipher-input"
                    value={symInput}
                    onChange={(event) => setSymInput(event.target.value)}
                    placeholder={symMode === 'encrypt' ? 'Type your message' : 'Paste the encrypted text'}
                    spellCheck={false}
                    className="ruled min-h-40!"
                />
                {symMode === 'encrypt' ? (
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Format
                        <select
                            value={encryptFormat}
                            onChange={(event) => setEncryptFormat(event.target.value === 'pgp' ? 'pgp' : 'aes')}
                            className="field w-full"
                        >
                            {ENCRYPT_FORMATS.map((format) => (
                                <option key={format.value} value={format.value}>
                                    {format.label}
                                </option>
                            ))}
                        </select>
                    </label>
                ) : isLegacyInput ? (
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Older format: pick the algorithm that encrypted it
                        <select
                            value={legacyAlgorithm}
                            onChange={(event) =>
                                setLegacyAlgorithm(LEGACY_ALGORITHMS.find((a) => a === event.target.value) ?? 'AES')
                            }
                            className="field w-full"
                        >
                            {LEGACY_ALGORITHMS.map((algorithm) => (
                                <option key={algorithm} value={algorithm}>
                                    {algorithm}
                                </option>
                            ))}
                        </select>
                    </label>
                ) : (
                    <p className="text-gray-600">The format is detected from the pasted text</p>
                )}
                <div className="flex flex-col gap-1">
                    <label htmlFor="cipher-key" className="font-medium text-ink">
                        Secret passphrase
                    </label>
                    <div className="flex items-center gap-3">
                        <input
                            id="cipher-key"
                            type={showSymKey ? 'text' : 'password'}
                            value={symKey}
                            onChange={(event) => setSymKey(event.target.value)}
                            placeholder="A strong passphrase"
                            autoComplete="off"
                            className="field min-w-0 flex-1"
                        />
                        <button
                            type="button"
                            onClick={() => setShowSymKey(!showSymKey)}
                            aria-label={showSymKey ? 'Hide passphrase' : 'Show passphrase'}
                            className="link-action"
                        >
                            {showSymKey ? 'Hide' : 'Show'}
                        </button>
                    </div>
                </div>
                {isLegacyInput && legacyAlgorithm === 'RC4Drop' && (
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Drop count
                        <input
                            type="number"
                            value={rc4Drop}
                            onChange={(event) => setRc4Drop(Number(event.target.value))}
                            className="field w-32"
                        />
                    </label>
                )}
                <button
                    type="button"
                    onClick={handleSymmetricProcess}
                    disabled={isSymLoading}
                    className="btn-primary self-start"
                >
                    {isSymLoading ? 'Working' : symMode === 'encrypt' ? 'Encrypt message' : 'Decrypt message'}
                </button>
            </Leaf>
            <Leaf
                title={symMode === 'encrypt' ? 'Sealed' : 'Opened'}
                actions={symOutput && <CopyButton value={symOutput} label="Copy result" />}
            >
                {symOutput ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {symOutput}
                    </pre>
                ) : (
                    <p className="text-gray-600">
                        {symMode === 'encrypt'
                            ? 'Write a message and a passphrase, then encrypt. Only that passphrase opens it again'
                            : 'Paste the encrypted text and its passphrase, then decrypt'}
                    </p>
                )}
            </Leaf>
        </Spread>
    );
}
