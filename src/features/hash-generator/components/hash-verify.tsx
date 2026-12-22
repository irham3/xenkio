'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Leaf, Spread } from '@/components/tools/spread';
import { HASH_ALGORITHMS } from '../constants';
import { detectAlgorithm, verifyHash as verifyHashUtil } from '../lib/hash-utils';
import type { HashAlgorithm } from '../types';

export function HashVerify({ modes }: { modes: ReactNode }) {
    const [verifyText, setVerifyText] = useState('');
    const [verifyHash, setVerifyHash] = useState('');
    const [verifyAlgorithm, setVerifyAlgorithm] = useState<HashAlgorithm>('SHA256');
    const [isMatch, setIsMatch] = useState<boolean | null>(null);
    const [isVerifying, setIsVerifying] = useState(false);

    const handleVerify = async () => {
        if (!verifyHash || !verifyText) {
            setIsMatch(null);
            return;
        }

        setIsVerifying(true);
        try {
            const match = await verifyHashUtil(verifyText, verifyHash, verifyAlgorithm);
            setIsMatch(match);
        } catch {
            setIsMatch(null);
            toast.error('The target is not a readable hash for this algorithm.');
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <Spread toolbar={modes}>
            <Leaf title="Text and hash">
                <label className="flex flex-col gap-1 font-medium text-ink">
                    Original text
                    <textarea
                        id="verify-text"
                        value={verifyText}
                        onChange={(event) => {
                            setVerifyText(event.target.value);
                            setIsMatch(null);
                        }}
                        placeholder="Enter the original text"
                        className="ruled min-h-24! font-normal"
                    />
                </label>
                <label className="flex flex-col gap-1 font-medium text-ink">
                    Algorithm
                    <select
                        value={verifyAlgorithm}
                        onChange={(event) => {
                            const next = HASH_ALGORITHMS.find((entry) => entry.id === event.target.value);
                            if (next) setVerifyAlgorithm(next.id);
                            setIsMatch(null);
                        }}
                        className="field w-full"
                    >
                        {HASH_ALGORITHMS.map((entry) => (
                            <option key={entry.id} value={entry.id}>
                                {entry.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col gap-1 font-medium text-ink">
                    Target hash
                    <input
                        id="verify-hash"
                        value={verifyHash}
                        onChange={(event) => {
                            setVerifyHash(event.target.value);
                            const detected = detectAlgorithm(event.target.value);
                            if (detected) setVerifyAlgorithm(detected);
                            setIsMatch(null);
                        }}
                        placeholder="Paste the hash"
                        spellCheck={false}
                        className="field w-full font-mono"
                    />
                </label>
                <button
                    type="button"
                    onClick={handleVerify}
                    disabled={isVerifying || !verifyText || !verifyHash}
                    className="btn-primary self-start"
                >
                    {isVerifying ? 'Verifying' : 'Verify hash'}
                </button>
            </Leaf>
            <Leaf title="Verdict">
                <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
                    {isMatch === null ? (
                        <p className="text-gray-600">Enter the text and a hash, then verify</p>
                    ) : (
                        <>
                            <p
                                className={`-rotate-6 border-4 border-double px-6 py-2 text-4xl font-semibold ${
                                    isMatch ? 'border-success-600 text-success-700' : 'border-error-600 text-error-600'
                                }`}
                            >
                                {isMatch ? 'Match' : 'No match'}
                            </p>
                            <p className="text-ink">
                                {isMatch ? 'The hash matches the text' : 'The hash does not match the text'}
                            </p>
                        </>
                    )}
                </div>
            </Leaf>
        </Spread>
    );
}
