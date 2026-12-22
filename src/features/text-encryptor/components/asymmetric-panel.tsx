'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { Choices, Leaf, Spread } from '@/components/tools/spread';
import { type KeyType } from '../utils/openpgp-utils';

const KEY_TYPES: { value: KeyType; label: string }[] = [
    { value: 'ECC', label: 'ECC (Curve25519)' },
    { value: 'RSA', label: 'RSA 4096' },
];

const ACTIONS = [
    { value: 'generate', label: 'Generate keys' },
    { value: 'encrypt', label: 'Encrypt' },
    { value: 'decrypt', label: 'Decrypt' },
] as const;

export function AsymmetricPanel({ kinds }: { kinds: ReactNode }) {
    const [asymAction, setAsymAction] = useState<(typeof ACTIONS)[number]['value']>('generate');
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

    const toolbar = (
        <>
            {kinds}
            <Choices
                legend="Key action"
                name="pgp-action"
                value={asymAction}
                options={ACTIONS}
                onChange={(action) => {
                    setAsymAction(action);
                    setAsymInputText('');
                    setAsymKeyInput('');
                    setAsymOutputText('');
                }}
            />
        </>
    );

    if (asymAction === 'generate') {
        return (
            <Spread toolbar={toolbar}>
                <Leaf title="Identity">
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Full name
                        <input
                            value={asymName}
                            onChange={(event) => setAsymName(event.target.value)}
                            placeholder="Alice Smith"
                            className="field w-full"
                        />
                    </label>
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Email address
                        <input
                            type="email"
                            value={asymEmail}
                            onChange={(event) => setAsymEmail(event.target.value)}
                            placeholder="alice@example.com"
                            className="field w-full"
                        />
                    </label>
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Algorithm
                        <select
                            value={asymAlgo}
                            onChange={(event) => setAsymAlgo(event.target.value === 'RSA' ? 'RSA' : 'ECC')}
                            className="field w-full"
                        >
                            {KEY_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Passphrase (optional)
                        <input
                            type="password"
                            value={asymPassphrase}
                            onChange={(event) => setAsymPassphrase(event.target.value)}
                            placeholder="Protects your private key"
                            autoComplete="new-password"
                            className="field w-full"
                        />
                    </label>
                    <button
                        type="button"
                        onClick={handleGenerateKeys}
                        disabled={isAsymLoading}
                        className="btn-primary self-start"
                    >
                        {isAsymLoading ? 'Generating' : 'Generate key pair'}
                    </button>
                </Leaf>
                <Leaf title="Your keys">
                    <KeyBlock
                        title="Public key"
                        value={generatedKeys?.pub}
                        note="Share this with anyone who sends you encrypted messages"
                    />
                    <KeyBlock title="Private key" value={generatedKeys?.priv} note="Never share your private key" />
                </Leaf>
            </Spread>
        );
    }

    const encrypting = asymAction === 'encrypt';

    return (
        <Spread toolbar={toolbar}>
            <Leaf title={encrypting ? 'Your message' : 'PGP message'} htmlFor="pgp-input">
                <textarea
                    id="pgp-input"
                    value={asymInputText}
                    onChange={(event) => setAsymInputText(event.target.value)}
                    placeholder={encrypting ? 'Enter the text to encrypt' : 'Paste the PGP message block'}
                    spellCheck={false}
                    className="ruled min-h-40!"
                />
                <label className="flex flex-col gap-1 font-medium text-ink">
                    {encrypting ? "Recipient's public key" : 'Your private key'}
                    <textarea
                        value={asymKeyInput}
                        onChange={(event) => setAsymKeyInput(event.target.value)}
                        placeholder={
                            encrypting
                                ? '-----BEGIN PGP PUBLIC KEY BLOCK-----'
                                : '-----BEGIN PGP PRIVATE KEY BLOCK-----'
                        }
                        spellCheck={false}
                        className="field min-h-28 w-full py-2 font-mono text-sm font-normal"
                    />
                </label>
                {!encrypting && (
                    <label className="flex flex-col gap-1 font-medium text-ink">
                        Passphrase
                        <input
                            type="password"
                            value={asymPassphrase}
                            onChange={(event) => setAsymPassphrase(event.target.value)}
                            placeholder="Only if the key has one"
                            autoComplete="off"
                            className="field w-full"
                        />
                    </label>
                )}
                <button
                    type="button"
                    onClick={handleAsymProcess}
                    disabled={isAsymLoading}
                    className="btn-primary self-start"
                >
                    {isAsymLoading ? 'Working' : encrypting ? 'Encrypt message' : 'Decrypt message'}
                </button>
            </Leaf>
            <Leaf
                title={encrypting ? 'Sealed' : 'Opened'}
                actions={asymOutputText && <CopyButton value={asymOutputText} label="Copy result" />}
            >
                {asymOutputText ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-all whitespace-pre-wrap">
                        {asymOutputText}
                    </pre>
                ) : (
                    <p className="text-gray-600">
                        {encrypting
                            ? 'Only the owner of the matching private key can read the result'
                            : 'The readable message appears here'}
                    </p>
                )}
            </Leaf>
        </Spread>
    );
}

function KeyBlock({ title, value, note }: { title: string; value: string | undefined; note: string }) {
    return (
        <div className="flex flex-col gap-1">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <h3 className="font-semibold text-ink">{title}</h3>
                {value && <CopyButton value={value} />}
            </div>
            {value && (
                <pre
                    tabIndex={0}
                    aria-label={title}
                    className="ruled max-h-48! min-h-24! break-all whitespace-pre-wrap"
                >
                    {value}
                </pre>
            )}
            <p className="text-gray-600">{note}</p>
        </div>
    );
}
