'use client';

import { useState, useCallback } from 'react';
import { DriveLinkImport } from '@/components/shared';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import {
    UploadSimple,
    Copy,
    Check,
    ShieldCheck,
    ShieldWarning,
    ArrowCounterClockwise,
    File as FileIcon,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useChecksum } from '../hooks/use-checksum';
import { CHECKSUM_ALGORITHMS } from '../constants';
import type { ChecksumAlgorithm } from '../types';
import { formatFileSize, verifyChecksum } from '../lib/checksum-utils';

const algorithmName = (id: ChecksumAlgorithm) => CHECKSUM_ALGORITHMS.find((a) => a.id === id)?.name ?? id;

export function ChecksumChecker() {
    const { file, checksums, progress, error, isComputing, expectedHash, setExpectedHash, handleFile, reset } =
        useChecksum();
    const [copied, setCopied] = useState<ChecksumAlgorithm | null>(null);

    const onDrop = useCallback(
        (accepted: File[]) => {
            if (accepted[0]) void handleFile(accepted[0]);
        },
        [handleFile],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false });

    const handleCopy = async (algorithm: ChecksumAlgorithm, hash: string) => {
        try {
            await navigator.clipboard.writeText(hash);
            setCopied(algorithm);
            setTimeout(() => setCopied(null), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const verification = checksums && expectedHash.trim() ? verifyChecksum(expectedHash, checksums) : null;
    const isMatch = verification?.status === 'match';

    return (
        <div className="panel overflow-hidden">
            <div className="grid lg:grid-cols-5 gap-0">
                <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <h2 className="text-sm font-semibold text-ink">File</h2>
                            <div
                                {...getRootProps({ 'aria-label': 'Choose a file to hash' })}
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
                                        ? 'Drop file here'
                                        : file
                                          ? 'Drop another file'
                                          : 'Drop any file here'}
                                </p>
                            </div>
                            {!file && <DriveLinkImport onFile={(imported) => onDrop([imported])} />}
                            {file && (
                                <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                                    <FileIcon className="w-5 h-5 text-primary-600 shrink-0 mt-0.5" aria-hidden />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-ink truncate" title={file.name}>
                                            {file.name}
                                        </p>
                                        <p className="text-xs text-gray-600 mt-0.5">
                                            {formatFileSize(file.size)}
                                            {file.type ? ` · ${file.type}` : ''}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="expected-checksum" className="text-sm font-semibold text-ink">
                                Verify checksum
                            </Label>
                            <Textarea
                                id="expected-checksum"
                                value={expectedHash}
                                onChange={(e) => setExpectedHash(e.target.value)}
                                placeholder="Paste the published checksum or a SHA256SUMS line"
                                spellCheck={false}
                                rows={3}
                                className={cn(
                                    'font-mono text-xs bg-surface',
                                    verification && (isMatch ? 'border-success-500' : 'border-error-500'),
                                )}
                            />
                            <p className="text-[11px] text-gray-600">The algorithm is detected from the length</p>

                            <div aria-live="polite">
                                <AnimatePresence mode="wait">
                                    {verification && (
                                        <motion.div
                                            key={verification.status}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className={cn(
                                                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border',
                                                isMatch
                                                    ? 'bg-success-50 text-success-700 border-success-500/30'
                                                    : 'bg-error-50 text-error-600 border-error-500/30',
                                            )}
                                        >
                                            {isMatch ? (
                                                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden />
                                            ) : (
                                                <ShieldWarning className="w-4 h-4 shrink-0" aria-hidden />
                                            )}
                                            {verification.status === 'unrecognized'
                                                ? 'No MD5, SHA or CRC32 value found in that text'
                                                : `${algorithmName(verification.algorithm)} ${isMatch ? 'matches' : 'does not match'}`}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {(file || expectedHash) && (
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
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-sm font-semibold text-ink">Computed checksums</h2>
                        {isComputing && (
                            <span className="text-xs font-medium text-primary-600 tabular-nums">
                                Computing {progress}%
                            </span>
                        )}
                    </div>

                    <div
                        className={cn('h-0.5 rounded-full mb-3 overflow-hidden', isComputing && 'bg-gray-200')}
                        {...(isComputing && {
                            role: 'progressbar',
                            'aria-label': 'Hashing progress',
                            'aria-valuenow': progress,
                        })}
                    >
                        {isComputing && (
                            <div
                                className="h-full bg-primary-500 transition-[width] duration-200"
                                style={{ width: `${progress}%` }}
                            />
                        )}
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mb-3 text-sm text-error-600 bg-error-50 border border-error-500/30 rounded-lg px-3 py-2"
                        >
                            {error}
                        </p>
                    )}

                    {!file ? (
                        <EmptyState>Choose a file to compute its checksums</EmptyState>
                    ) : (
                        <ul className="bg-surface rounded-xl border border-gray-200 overflow-hidden">
                            {CHECKSUM_ALGORITHMS.map(({ id, name }) => {
                                const hash = checksums?.[id];
                                const status =
                                    verification &&
                                    verification.status !== 'unrecognized' &&
                                    verification.algorithm === id
                                        ? verification.status
                                        : null;

                                return (
                                    <li
                                        key={id}
                                        className={cn(
                                            'flex items-center gap-3 px-4 py-3 border-b border-gray-100 last:border-b-0',
                                            status === 'match' && 'bg-success-50/60',
                                            status === 'mismatch' && 'bg-error-50/40',
                                        )}
                                    >
                                        <span className="w-16 shrink-0 text-xs font-semibold text-gray-600 font-mono">
                                            {name}
                                        </span>
                                        <span className="flex-1 min-w-0 font-mono text-[11px] text-gray-600 break-all leading-relaxed">
                                            {hash ?? (isComputing ? 'Working' : 'Unavailable')}
                                        </span>
                                        {hash && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(id, hash)}
                                                className="shrink-0 p-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-primary-50 hover:text-primary-600 transition-colors cursor-pointer"
                                                aria-label={`Copy ${name}`}
                                            >
                                                {copied === id ? (
                                                    <Check className="w-3.5 h-3.5 text-success-600" aria-hidden />
                                                ) : (
                                                    <Copy className="w-3.5 h-3.5" aria-hidden />
                                                )}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}
