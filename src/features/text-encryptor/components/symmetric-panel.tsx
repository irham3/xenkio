'use client';

import { useState } from 'react';
import { Lock, LockOpen, Key, ArrowsClockwise, Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CopyButton, ClearButton } from '@/components/shared';
import { decryptAesGcm, encryptAesGcm, isAesGcmMessage } from '../utils/aes-gcm';
import { LEGACY_ALGORITHMS, type LegacyAlgorithm } from '../utils/legacy-algorithms';

const ENCRYPT_FORMATS = [
    { value: 'aes', label: 'AES-256-GCM (recommended)' },
    { value: 'pgp', label: 'OpenPGP password message (GnuPG compatible)' },
] as const;

type EncryptFormat = (typeof ENCRYPT_FORMATS)[number]['value'];

const detectFormat = (message: string): EncryptFormat | 'legacy' => {
    if (message.trim().startsWith('-----BEGIN PGP MESSAGE-----')) return 'pgp';
    return isAesGcmMessage(message) ? 'aes' : 'legacy';
};

export function SymmetricPanel() {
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
        <Card className="p-8 panel space-y-8">
            {/* Top Controls: Mode & Algo */}
            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div className="space-y-4">
                    <Label className="text-base font-semibold text-ink">Operation mode</Label>
                    <div className="flex bg-gray-50 p-1.5 rounded-xl border border-gray-200">
                        <button
                            onClick={() => {
                                setSymMode('encrypt');
                                setSymOutput('');
                            }}
                            className={cn(
                                'flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer',
                                symMode === 'encrypt'
                                    ? 'bg-solid text-white'
                                    : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                            )}
                        >
                            <Lock className="w-4 h-4" weight="duotone" /> Encrypt
                        </button>
                        <button
                            onClick={() => {
                                setSymMode('decrypt');
                                setSymOutput('');
                            }}
                            className={cn(
                                'flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer',
                                symMode === 'decrypt'
                                    ? 'bg-solid text-white'
                                    : 'text-gray-600 hover:text-gray-700 hover:bg-surface',
                            )}
                        >
                            <LockOpen className="w-4 h-4" weight="duotone" /> Decrypt
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
                    <Label className="text-base font-semibold text-ink">Format</Label>
                    {symMode === 'encrypt' ? (
                        <Select
                            value={encryptFormat}
                            onValueChange={(v) => setEncryptFormat(v === 'pgp' ? 'pgp' : 'aes')}
                        >
                            <SelectTrigger className="h-[52px] bg-surface border-gray-200 focus:ring-primary-500 rounded-xl px-4">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {ENCRYPT_FORMATS.map((format) => (
                                    <SelectItem key={format.value} value={format.value}>
                                        {format.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : isLegacyInput ? (
                        <>
                            <Select
                                value={legacyAlgorithm}
                                onValueChange={(v) =>
                                    setLegacyAlgorithm(LEGACY_ALGORITHMS.find((a) => a === v) ?? 'AES')
                                }
                            >
                                <SelectTrigger className="h-[52px] bg-surface border-gray-200 focus:ring-primary-500 rounded-xl px-4">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {LEGACY_ALGORITHMS.map((algorithm) => (
                                        <SelectItem key={algorithm} value={algorithm}>
                                            {algorithm}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-600">Older format: pick the algorithm that encrypted it</p>
                        </>
                    ) : (
                        <p className="text-sm text-gray-600 py-3">Detected from the pasted text</p>
                    )}
                </div>
            </div>

            {/* Input & Key */}
            <div className="grid lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <Label className="text-sm font-medium text-gray-700">Message input</Label>
                        <ClearButton
                            onClick={() => {
                                setSymInput('');
                                setSymOutput('');
                            }}
                        />
                    </div>
                    <Textarea
                        value={symInput}
                        onChange={(e) => setSymInput(e.target.value)}
                        placeholder={
                            symMode === 'encrypt'
                                ? 'Type your plain text message here...'
                                : 'Paste the encrypted text here...'
                        }
                        className="min-h-[200px] font-mono text-sm bg-gray-50/50 border-gray-200 focus:ring-primary-500 focus:bg-surface transition-colors rounded-xl resize-none p-4"
                    />
                </div>

                <div className="space-y-6">
                    <div className="space-y-4">
                        <Label className="flex items-center gap-2 text-sm font-semibold text-ink">
                            <Key className="w-4 h-4 text-primary-700" /> Secret passphrase
                        </Label>
                        <div className="relative">
                            <Input
                                type={showSymKey ? 'text' : 'password'}
                                value={symKey}
                                onChange={(e) => setSymKey(e.target.value)}
                                className="pr-10 bg-surface border-gray-200 h-11 rounded-lg"
                                placeholder="Enter strong password..."
                            />
                            <button
                                type="button"
                                onClick={() => setShowSymKey(!showSymKey)}
                                aria-label={showSymKey ? 'Hide passphrase' : 'Show passphrase'}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                                {showSymKey ? (
                                    <EyeSlash className="w-4 h-4" weight="duotone" />
                                ) : (
                                    <Eye className="w-4 h-4" weight="duotone" />
                                )}
                            </button>
                        </div>
                        {isLegacyInput && legacyAlgorithm === 'RC4Drop' && (
                            <div className="pt-2">
                                <Label className="text-xs">Drop count</Label>
                                <Input
                                    type="number"
                                    value={rc4Drop}
                                    onChange={(e) => setRc4Drop(Number(e.target.value))}
                                    className="bg-surface mt-1"
                                />
                            </div>
                        )}
                    </div>

                    <Button
                        onClick={handleSymmetricProcess}
                        disabled={isSymLoading}
                        className={cn(
                            'w-full h-12 text-base font-semibold transition-colors cursor-pointer',
                            'bg-solid hover:bg-solid-hover text-white',
                        )}
                    >
                        {isSymLoading ? (
                            <ArrowsClockwise className="w-5 h-5 animate-spin mr-2" weight="duotone" />
                        ) : symMode === 'encrypt' ? (
                            <Lock className="w-5 h-5 mr-2" weight="duotone" />
                        ) : (
                            <LockOpen className="w-5 h-5 mr-2" weight="duotone" />
                        )}
                        {symMode === 'encrypt' ? 'Encrypt message' : 'Decrypt message'}
                    </Button>
                </div>
            </div>

            {/* Output */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
                <div className="flex justify-between items-center">
                    <Label className="text-sm font-semibold text-ink">Result output</Label>
                    <CopyButton value={symOutput} label="Copy result" />
                </div>
                <Textarea
                    readOnly
                    value={symOutput}
                    className="min-h-[120px] font-mono text-sm bg-gray-50 border-gray-200 text-gray-600 rounded-xl"
                    placeholder="Result will appear here..."
                />
            </div>
        </Card>
    );
}
