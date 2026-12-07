'use client';

import { DriveLinkImport } from '@/components/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadSimple, Copy, Check, ShieldCheck, ShieldWarning, ArrowCounterClockwise } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared';
import { BatchList } from '@/components/tools/batch-list';
import { Label } from '@/components/ui/label';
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
                <p
                    role="status"
                    className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium',
                        isMatch
                            ? 'border-success-500/30 bg-success-50 text-success-700'
                            : 'border-error-500/30 bg-error-50 text-error-600',
                    )}
                >
                    {isMatch ? (
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
                    ) : (
                        <ShieldWarning className="h-4 w-4 shrink-0" aria-hidden />
                    )}
                    {verification.status === 'unrecognized'
                        ? 'No MD5, SHA or CRC32 value found in the pasted text'
                        : `${algorithmName(verification.algorithm)} ${isMatch ? 'matches' : 'does not match'}`}
                </p>
            )}
            <ul className="overflow-hidden rounded-xl border border-gray-200 bg-surface">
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
                                'flex items-center gap-3 border-b border-gray-100 px-3 py-2 last:border-b-0',
                                status === 'match' && 'bg-success-50/60',
                                status === 'mismatch' && 'bg-error-50/40',
                            )}
                        >
                            <span className="w-14 shrink-0 font-mono text-xs font-semibold text-gray-600">{name}</span>
                            <span className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-gray-600">
                                {hash}
                            </span>
                            <button
                                type="button"
                                onClick={() => void handleCopy(id, hash)}
                                className="shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-gray-50 p-1.5 text-gray-600 transition-colors hover:bg-primary-50 hover:text-primary-600"
                                aria-label={`Copy ${name}`}
                            >
                                {copied === id ? (
                                    <Check className="h-3.5 w-3.5 text-success-600" aria-hidden />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" aria-hidden />
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export function ChecksumChecker() {
    const { items, add, remove, retry, cancelOne, cancelAll, clear, isBusy, expectedHash, setExpectedHash, reset } =
        useChecksum();
    useLeaveGuard(isBusy, cancelAll);

    const onDrop = useCallback((accepted: File[]) => add(accepted), [add]);
    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true });

    return (
        <div className="panel overflow-hidden">
            <div className="grid lg:grid-cols-5 gap-0">
                <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <h2 className="text-sm font-semibold text-ink">Files</h2>
                            <div
                                {...getRootProps({ 'aria-label': 'Choose files to hash' })}
                                className={cn(
                                    'flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors text-center',
                                    isDragActive
                                        ? 'border-primary-400 bg-primary-50/60'
                                        : 'border-gray-200 bg-gray-50 hover:border-primary-300 hover:bg-primary-50/30',
                                )}
                            >
                                <input {...getInputProps()} />
                                <UploadSimple className="h-8 w-8 text-brand" aria-hidden />
                                <p className="text-sm font-medium text-gray-700">
                                    {isDragActive
                                        ? 'Drop files here'
                                        : items.length > 0
                                          ? 'Drop more files'
                                          : 'Drop any files here'}
                                </p>
                            </div>
                            <DriveLinkImport onFile={(file) => add([file])} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expected-checksum" className="text-sm font-semibold text-ink">
                                Verify checksum
                            </Label>
                            <Textarea
                                id="expected-checksum"
                                value={expectedHash}
                                onChange={(e) => setExpectedHash(e.target.value)}
                                placeholder="Paste the published checksum or a SHA256SUMS list"
                                spellCheck={false}
                                rows={3}
                                className="font-mono text-xs bg-surface"
                            />
                            <p className="text-[11px] text-gray-600">
                                The algorithm is detected from the length. Every file is checked against what you paste
                            </p>
                        </div>

                        {(items.length > 0 || expectedHash) && (
                            <Button
                                onClick={reset}
                                variant="outline"
                                className="w-full border-gray-200 hover:bg-gray-100 text-gray-600"
                            >
                                <ArrowCounterClockwise className="w-4 h-4 mr-2" aria-hidden />
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[360px]">
                    <h2 className="mb-3 text-sm font-semibold text-ink">Computed checksums</h2>
                    {items.length === 0 ? (
                        <EmptyState>Choose files to compute their checksums</EmptyState>
                    ) : (
                        <BatchList
                            items={items}
                            renderDone={(item) =>
                                item.result && <ChecksumRows checksums={item.result} expectedHash={expectedHash} />
                            }
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
