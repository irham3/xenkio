'use client';

import { useState } from 'react';
import { CheckCircle, DownloadSimple, LockSimple, LockSimpleOpen } from '@phosphor-icons/react/dist/ssr';
import { OutputFiles } from '@/components/tools/output-files';
import { FilePreview } from '@/components/tools/file-preview';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { safeName, save } from '@/lib/batch-download';
import { downloadZipped } from '../lib/zip-download';
import { baseName } from '../lib/names';
import type { useCryptoJob } from '../hooks/use-crypto-job';

/** Longer lists are summarised, so a large folder stays quick. */
const SHOWN = 100;

interface RunPanelProps {
    action: 'Encrypt' | 'Decrypt';
    job: ReturnType<typeof useCryptoJob>;
    /** Why the button cannot be pressed yet, or null. */
    problem: string | null;
    onRun: () => void;
    onStartOver: () => void;
    /** Keeps only the files at these positions, to try them with another key. */
    onRetry: (indexes: number[]) => void;
}

export function RunPanel({ action, job, problem, onRun, onStartOver, onRetry }: RunPanelProps) {
    const { status, done, total, results, errors } = job;
    const percent = total ? Math.min(100, Math.floor((done / total) * 100)) : 0;
    const blobs = results.flatMap(({ name, blob }) => (blob ? [{ name, blob }] : []));
    const onDisk = results.filter((result) => !result.blob);
    const savedShown = onDisk.slice(0, SHOWN);
    const Icon = action === 'Encrypt' ? LockSimple : LockSimpleOpen;
    const [zipError, setZipError] = useState<string | null>(null);
    const downloadZip = () => {
        setZipError(null);
        downloadZipped(blobs, `${action.toLowerCase()}ed-files.zip`).catch(() =>
            setZipError('This browser ran out of memory making the ZIP. Download the files one by one.'),
        );
    };

    if (status === 'running') {
        return (
            <div className="space-y-3">
                <Progress
                    value={percent}
                    role="progressbar"
                    aria-label={`${action}ion progress`}
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-gray-700" aria-live="polite">
                        {done === 0 ? (
                            'Preparing the key. A passphrase takes a few seconds.'
                        ) : (
                            <span className="font-mono tabular-nums">
                                {percent}% · {formatSize(done)} of {formatSize(total)}
                            </span>
                        )}
                    </p>
                    <Button type="button" variant="outline" onClick={job.reset}>
                        Cancel
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {errors.length > 0 && (
                <ul role="alert" className="space-y-1.5 text-sm text-error-600">
                    {errors.slice(0, SHOWN).map((error) => (
                        <li key={error.index} className="break-all">
                            <span className="font-medium">{error.name}:</span> {error.message}
                        </li>
                    ))}
                    {errors.length > SHOWN && <li>And {errors.length - SHOWN} more.</li>}
                </ul>
            )}

            {onDisk.length > 0 && (
                <div className="space-y-1.5" aria-live="polite">
                    <p className="flex items-center gap-2 font-medium text-ink">
                        <CheckCircle className="size-5 text-success-600" weight="fill" aria-hidden />
                        Saved to your disk
                    </p>
                    <ul className="text-sm text-gray-700">
                        {savedShown.map((result) => (
                            <li key={result.name} className="break-all">
                                {result.name}{' '}
                                <span className="font-mono text-xs tabular-nums">{formatSize(result.size)}</span>
                            </li>
                        ))}
                        {onDisk.length > SHOWN && <li>And {onDisk.length - SHOWN} more.</li>}
                    </ul>
                </div>
            )}

            {blobs.length === 1 && (
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <FilePreview file={blobs[0].blob} name={blobs[0].name} />
                        <p className="min-w-0 break-all text-sm text-gray-700" aria-live="polite">
                            {blobs[0].name}{' '}
                            <span className="font-mono text-xs tabular-nums">{formatSize(blobs[0].blob.size)}</span>
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="lg"
                        className="w-full"
                        onClick={() => save(blobs[0].blob, safeName(baseName(blobs[0].name)))}
                    >
                        <DownloadSimple className="mr-2 size-5" weight="bold" aria-hidden />
                        Download
                    </Button>
                </div>
            )}
            {blobs.length > 1 && (
                <OutputFiles
                    files={blobs}
                    zipName={`${action.toLowerCase()}ed-files.zip`}
                    onDownloadAll={downloadZip}
                />
            )}
            {zipError && (
                <p role="alert" className="text-sm text-error-600">
                    {zipError}
                </p>
            )}

            {results.length > 0 ? (
                <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                        {errors.length > 0 && (
                            <Button type="button" variant="outline" onClick={() => onRetry(errors.map((e) => e.index))}>
                                Try the failed files again
                            </Button>
                        )}
                        <Button type="button" variant="outline" onClick={onStartOver}>
                            Start over
                        </Button>
                    </div>
                    {errors.length > 0 && blobs.length > 0 && (
                        <p className="text-sm text-gray-600">Download the finished files before trying again.</p>
                    )}
                </div>
            ) : (
                <div className="space-y-2">
                    <Button type="button" size="lg" className="w-full" disabled={problem !== null} onClick={onRun}>
                        <Icon className="mr-2 size-5" weight="bold" aria-hidden />
                        {action}
                    </Button>
                    {problem && <p className="text-sm text-gray-600">{problem}</p>}
                </div>
            )}
        </div>
    );
}
