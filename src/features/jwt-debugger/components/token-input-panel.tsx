'use client';

import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { Leaf } from '@/components/tools/spread';
import { decodeToken, normalizeToken, usesSharedSecret } from '../lib/jwt';
import type { JwtOptions } from '../types';

interface TokenInputPanelProps {
    options: JwtOptions;
    updateOption: <K extends keyof JwtOptions>(key: K, value: JwtOptions[K]) => void;
}

/** The key field follows the token's own algorithm when decoding. */
function activeAlgorithm({ mode, token, algorithm }: JwtOptions): string {
    if (mode === 'encode') return algorithm;
    try {
        return decodeToken(normalizeToken(token)).header.alg ?? algorithm;
    } catch {
        return algorithm;
    }
}

export function TokenInputPanel({ options, updateOption }: TokenInputPanelProps) {
    const isDecode = options.mode === 'decode';
    const isSharedSecret = usesSharedSecret(activeAlgorithm(options));
    const source = isDecode ? options.token : options.payload;
    const keyLabel = isSharedSecret ? 'Shared secret' : isDecode ? 'Public key' : 'Private key';

    const handleReSign = () => {
        try {
            const current = JSON.parse(options.payload);
            const iat = Math.floor(Date.now() / 1000);
            const lifetime =
                typeof current.exp === 'number' && typeof current.iat === 'number' ? current.exp - current.iat : null;
            const next = { ...current, iat, ...(lifetime === null ? {} : { exp: iat + lifetime }) };
            updateOption('payload', JSON.stringify(next, null, 2));
        } catch {
            toast.error('Fix the payload JSON first.');
        }
    };

    return (
        <Leaf
            title={isDecode ? 'Encoded token' : 'Payload (JSON)'}
            htmlFor="jwt-source"
            actions={
                <>
                    {!isDecode && (
                        <button type="button" onClick={handleReSign} className="link-action">
                            Re-sign token
                        </button>
                    )}
                    {source && <CopyButton value={source} />}
                </>
            }
        >
            <textarea
                id="jwt-source"
                value={source}
                onChange={(event) => updateOption(isDecode ? 'token' : 'payload', event.target.value)}
                placeholder={isDecode ? 'Paste a JWT' : 'Payload JSON'}
                spellCheck={false}
                className="ruled break-all"
            />
            <div className="flex flex-col gap-1">
                <label htmlFor="jwt-key" className="font-medium text-ink">
                    {keyLabel}
                </label>
                {isSharedSecret ? (
                    <>
                        <div className="flex items-center gap-3">
                            <input
                                id="jwt-key"
                                type="text"
                                value={options.secret}
                                onChange={(event) => updateOption('secret', event.target.value)}
                                placeholder="your-256-bit-secret"
                                autoComplete="off"
                                spellCheck={false}
                                className="field min-w-0 flex-1 font-mono"
                            />
                            {options.secret && <CopyButton value={options.secret} />}
                        </div>
                        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={options.isBase64Secret}
                                onChange={(event) => updateOption('isBase64Secret', event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            Secret is Base64 encoded
                        </label>
                    </>
                ) : (
                    <textarea
                        id="jwt-key"
                        value={options.secret}
                        onChange={(event) => updateOption('secret', event.target.value)}
                        placeholder={
                            isDecode
                                ? '-----BEGIN PUBLIC KEY----- or a public JWK'
                                : '-----BEGIN PRIVATE KEY----- or a private JWK'
                        }
                        spellCheck={false}
                        className="field min-h-28 w-full py-2 font-mono text-sm"
                    />
                )}
            </div>
        </Leaf>
    );
}
