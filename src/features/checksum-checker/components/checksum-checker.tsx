'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ChecksumScene } from './checksum-scene';
import { BatchList } from '@/components/tools/batch-list';
import { Textarea } from '@/components/ui/textarea';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { useChecksum } from '../hooks/use-checksum';
import { CHECKSUM_ALGORITHMS } from '../constants';
import type { ChecksumAlgorithm, Checksums } from '../types';
import { verifyChecksum } from '../lib/checksum-utils';

const algorithmName = (id: ChecksumAlgorithm) => CHECKSUM_ALGORITHMS.find((a) => a.id === id)?.name ?? id;

interface ChecksumRowsProps {
    checksums: Checksums;
    expectedHash: string;
}

/** Every hash of one file with a copy button each, and the verdict when a checksum was pasted. */
function ChecksumRows({ checksums, expectedHash }: ChecksumRowsProps) {
    const [copied, setCopied] = useState<ChecksumAlgorithm | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        [],
    );

    const handleCopy = async (algorithm: ChecksumAlgorithm, hash: string) => {
        try {
            await navigator.clipboard.writeText(hash);
            setCopied(algorithm);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(null), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const verification = expectedHash.trim() ? verifyChecksum(expectedHash, checksums) : null;
    const isMatch = verification?.status === 'match';

    return (
        <div className="min-w-0 flex-1 space-y-2">
            {verification && (
                <p role="status" className={cn('font-semibold', isMatch ? 'text-success-700' : 'text-error-600')}>
                    {verification.status === 'unrecognized'
                        ? 'No MD5, SHA or CRC32 value found in the pasted text'
                        : `${algorithmName(verification.algorithm)} ${isMatch ? 'matches' : 'does not match'}`}
                </p>
            )}
            <ul className="divide-y divide-dashed divide-gray-300">
                {CHECKSUM_ALGORITHMS.map(({ id, name }) => {
                    const hash = checksums[id];
                    const status =
                        verification && verification.status !== 'unrecognized' && verification.algorithm === id
                            ? verification.status
                            : null;
                    return (
                        <li
                            key={id}
                            className={cn(
                                'flex items-center gap-3 py-1',
                                status === 'match' && 'bg-success-50',
                                status === 'mismatch' && 'bg-error-50',
                            )}
                        >
                            <span className="w-20 shrink-0 text-[0.9375rem] font-medium text-ink">{name}</span>
                            <span className="min-w-0 flex-1 font-mono text-sm break-all text-gray-700">{hash}</span>
                            <button
                                type="button"
                                onClick={() => void handleCopy(id, hash)}
                                className="link-action shrink-0"
                                aria-label={`Copy ${name}`}
                            >
                                {copied === id ? 'Copied' : 'Copy'}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function ChecksumChecker() {
    const { items, add, remove, retry, cancelOne, cancelAll, isBusy, expectedHash, setExpectedHash } = useChecksum();
    useLeaveGuard(isBusy, cancelAll);

    const onDrop = useCallback((accepted: File[]) => add(accepted), [add]);
    const dropzone = useDropzone({ onDrop, multiple: true });

    if (items.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop any file here"
                hint="Get MD5, SHA and CRC32 values, and check them against the published one"
                action="Choose files"
                inputLabel="Choose files to hash"
                onFiles={add}
                sample={{ label: 'Try a sample ZIP', files: ['archive'] }}
                scene={<ChecksumScene />}
            />
        );
    }

    return (
        <div className="space-y-8">
            <div className="space-y-2">
                <label htmlFor="expected-checksum" className="block text-xl font-semibold text-ink">
                    Verify checksum
                </label>
                <Textarea
                    id="expected-checksum"
                    value={expectedHash}
                    onChange={(e) => setExpectedHash(e.target.value)}
                    placeholder="Paste the published checksum or a SHA256SUMS list"
                    spellCheck={false}
                    rows={4}
                    className="bg-surface font-mono text-sm"
                />
                <p className="text-gray-600">
                    The algorithm is detected from the length. Every file is checked against what you paste
                </p>
            </div>

            <div className="min-w-0 space-y-4">
                <h2 className="text-xl font-semibold text-ink">Computed checksums</h2>
                <BatchList
                    items={items}
                    renderDone={(item) =>
                        item.result && <ChecksumRows checksums={item.result} expectedHash={expectedHash} />
                    }
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                />
                <AddFiles dropzone={dropzone} label="Add more files" drive={{ onFiles: add }} />
            </div>
        </div>
    );
}
