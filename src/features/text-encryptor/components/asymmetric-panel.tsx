'use client';

import { useState } from 'react';
import { Lock, LockOpen, Key, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { type KeyType } from '../utils/openpgp-utils';
import { cn } from '@/lib/utils';
import { CopyButton, ClearButton } from '@/components/shared';
import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';

const KEY_TYPES: { value: KeyType; label: string }[] = [
    { value: 'ECC', label: 'ECC (Curve25519)' },
    { value: 'RSA', label: 'RSA 4096' },
];

const ACTIONS = ['generate', 'encrypt', 'decrypt'] as const;

export function AsymmetricPanel() {
    const [asymAction, setAsymAction] = useState<(typeof ACTIONS)[number]>('generate');
    const [asymAlgo, setAsymAlgo] = useState<KeyType>('ECC');
    const [asymName, setAsymName] = useState('User');
    const [asymEmail, setAsymEmail] = useState('user@example.com');
    const [asymPassphrase, setAsymPassphrase] = useState('');
    const [generatedKeys, setGeneratedKeys] = useState<{ pub: string; priv: string } | null>(null);

    const [asymInputText, setAsymInputText] = useState('');
    const [asymKeyInput, setAsymKeyInput] = useState('');
    const [asymOutputText, setAsymOutputText] = useState('');
    const [isAsymLoading, setIsAsymLoading] = useState(false);

    const handleGenerateKeys = async () => {
        if (!asymName.trim() || !asymEmail.trim()) return toast.error('Name and email are required');
        setIsAsymLoading(true);
        try {
            const { generateKeyPair } = await import('../utils/openpgp-utils');
            const keys = await generateKeyPair(
                asymAlgo,
                { name: asymName.trim(), email: asymEmail.trim() },
                asymPassphrase,
            );
            setGeneratedKeys({ pub: keys.publicKey, priv: keys.privateKey });
            toast.success('Key pair generated');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Key generation failed');
        } finally {
            setIsAsymLoading(false);
        }
    };

    const handleAsymProcess = async () => {
        if (!asymInputText.trim()) return toast.error('Enter text to process');
        if (!asymKeyInput.trim())
            return toast.error(asymAction === 'encrypt' ? 'Public key required' : 'Private key required');

        setIsAsymLoading(true);
        try {
            const { encryptWithPublicKey, decryptWithPrivateKey } = await import('../utils/openpgp-utils');
            setAsymOutputText(
                asymAction === 'encrypt'
                    ? await encryptWithPublicKey(asymInputText, asymKeyInput.trim())
                    : await decryptWithPrivateKey(asymInputText.trim(), asymKeyInput.trim(), asymPassphrase),
            );
            toast.success(asymAction === 'encrypt' ? 'Encrypted' : 'Decrypted');
        } catch (e) {
            setAsymOutputText('');
            toast.error(e instanceof Error ? e.message : 'Operation failed');
        } finally {
            setIsAsymLoading(false);
        }
    };

    return (
        <Card className="p-8 panel">
            {/* Action Toggle */}
            <div className="flex justify-center mb-10">
                <div className="flex bg-washi-deep p-1 rounded-full [&_button]:min-h-11 [&_button]:rounded-full">
                    {ACTIONS.map((action) => (
                        <button
                            key={action}
                            onClick={() => {
                                setAsymAction(action);
                                setAsymInputText('');
                                setAsymKeyInput('');
                                setAsymOutputText('');
                            }}
                            className={cn(
                                'px-6 py-2.5 rounded-lg text-sm font-semibold first-letter:uppercase transition-colors cursor-pointer',
                                asymAction === action
                                    ? 'bg-solid text-white'
                                    : 'text-gray-600 hover:text-ink hover:bg-surface',
                            )}
                        >
                            {action === 'generate' ? 'Generate keys' : action}
                        </button>
                    ))}
                </div>
            </div>

            {/* GENERATE KEYS UI */}
            {asymAction === 'generate' && (
                <div className="grid md:grid-cols-2 gap-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-6">
                        <div className="space-y-6">
                            <h3 className="border-b border-gray-200 pb-4 font-semibold text-ink">Identity details</h3>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Full name</Label>
                                    <Input
                                        value={asymName}
                                        onChange={(e) => setAsymName(e.target.value)}
                                        className="bg-surface border-gray-200"
                                        placeholder="e.g. Alice Smith"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Email address</Label>
                                    <Input
                                        value={asymEmail}
                                        onChange={(e) => setAsymEmail(e.target.value)}
                                        className="bg-surface border-gray-200"
                                        placeholder="e.g. alice@example.com"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Algorithm</Label>
                                    <Select
                                        value={asymAlgo}
                                        onValueChange={(v) => setAsymAlgo(v === 'RSA' ? 'RSA' : 'ECC')}
                                    >
                                        <SelectTrigger className="bg-surface border-gray-200">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {KEY_TYPES.map((a) => (
                                                <SelectItem key={a.value} value={a.value}>
                                                    {a.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Passphrase (optional)</Label>
                                    <Input
                                        type="password"
                                        value={asymPassphrase}
                                        onChange={(e) => setAsymPassphrase(e.target.value)}
                                        className="bg-surface border-gray-200"
                                        placeholder="Protect your private key..."
                                    />
                                </div>

                                <Button
                                    onClick={handleGenerateKeys}
                                    disabled={isAsymLoading}
                                    className="w-full h-11 bg-solid hover:bg-solid-hover font-semibold text-white mt-4 cursor-pointer"
                                >
                                    {isAsymLoading && (
                                        <ArrowsClockwise className="w-4 h-4 animate-spin mr-2" weight="duotone" />
                                    )}
                                    Generate key pair
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <Label className="flex items-center gap-2">
                                    <Lock className="w-3 h-3" weight="duotone" /> Public key
                                </Label>
                                <CopyButton value={generatedKeys?.pub || ''} />
                            </div>
                            <Textarea
                                readOnly
                                value={generatedKeys?.pub || ''}
                                className="h-[160px] font-mono text-xs bg-gray-50 border-gray-200 text-gray-600 resize-none rounded-xl"
                                placeholder="Generated public key will appear here..."
                            />
                            <p className="text-xs text-gray-600">
                                Share this with anyone who sends you encrypted messages
                            </p>
                        </div>

                        <div className="space-y-4 pt-2 border-t border-gray-100">
                            <div className="flex justify-between items-center">
                                <Label className="flex items-center gap-2">
                                    <Key className="w-3 h-3" /> Private key
                                </Label>
                                <CopyButton value={generatedKeys?.priv || ''} />
                            </div>
                            <Textarea
                                readOnly
                                value={generatedKeys?.priv || ''}
                                className="h-[160px] font-mono text-xs bg-gray-50 border-gray-200 text-gray-600 resize-none rounded-xl"
                                placeholder="Generated private key will appear here..."
                            />
                            <p className="text-xs text-error-600 font-medium">Never share your private key</p>
                        </div>
                    </div>
                </div>
            )}

            {/* ENCRYPT/DECRYPT UI */}
            {asymAction !== 'generate' && (
                <div className="grid lg:grid-cols-2 gap-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-6">
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <Label className="text-base font-semibold">Message content</Label>
                                <ClearButton onClick={() => setAsymInputText('')} />
                            </div>
                            <Textarea
                                value={asymInputText}
                                onChange={(e) => setAsymInputText(e.target.value)}
                                className="min-h-[240px] bg-gray-50/50 border-gray-200 focus:bg-surface transition-colors rounded-xl p-4 font-mono text-sm"
                                placeholder={
                                    asymAction === 'encrypt'
                                        ? 'Enter text you want to encrypt...'
                                        : 'Paste the PGP message block to decrypt...'
                                }
                            />
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-3">
                                <Label className="flex items-center gap-2 font-semibold text-ink">
                                    {asymAction === 'encrypt' ? (
                                        <ShieldCheck className="w-4 h-4 text-primary-700" weight="duotone" />
                                    ) : (
                                        <Key className="w-4 h-4 text-primary-700" />
                                    )}
                                    {asymAction === 'encrypt' ? "Recipient's public key" : 'Your private key'}
                                </Label>
                                <Textarea
                                    value={asymKeyInput}
                                    onChange={(e) => setAsymKeyInput(e.target.value)}
                                    className="h-[120px] font-mono text-xs bg-surface border-gray-200 resize-none rounded-xl"
                                    placeholder={
                                        asymAction === 'encrypt'
                                            ? '-----BEGIN PGP PUBLIC KEY BLOCK-----...'
                                            : '-----BEGIN PGP PRIVATE KEY BLOCK-----...'
                                    }
                                />
                            </div>

                            {asymAction === 'decrypt' && (
                                <div className="space-y-2 pt-2">
                                    <Label>Passphrase</Label>
                                    <Input
                                        type="password"
                                        value={asymPassphrase}
                                        onChange={(e) => setAsymPassphrase(e.target.value)}
                                        className="bg-surface border-gray-200"
                                        placeholder="Enter key passphrase if set..."
                                    />
                                </div>
                            )}

                            <Button
                                onClick={handleAsymProcess}
                                disabled={isAsymLoading}
                                className="w-full h-11 mt-2 font-semibold bg-solid hover:bg-solid-hover text-white cursor-pointer"
                            >
                                {isAsymLoading ? (
                                    <span className="flex items-center gap-2">
                                        <ArrowsClockwise className="w-4 h-4 animate-spin" weight="duotone" />{' '}
                                        Processing...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        {asymAction === 'encrypt' ? (
                                            <Lock className="w-4 h-4" weight="duotone" />
                                        ) : (
                                            <LockOpen className="w-4 h-4" weight="duotone" />
                                        )}
                                        {asymAction === 'encrypt' ? 'Encrypt message' : 'Decrypt message'}
                                    </span>
                                )}
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <Label className="text-base font-semibold">Processed output</Label>
                            <CopyButton value={asymOutputText} label="Copy result" />
                        </div>
                        <Textarea
                            readOnly
                            value={asymOutputText}
                            className="h-full min-h-[400px] font-mono text-sm bg-gray-50 border-gray-200 text-gray-700 rounded-xl"
                            placeholder="The result will be shown here..."
                        />
                    </div>
                </div>
            )}
        </Card>
    );
}
