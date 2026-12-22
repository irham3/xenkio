'use client';

import { useState } from 'react';
import { CheckCircle, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { OutputFiles } from '@/components/tools/output-files';
import { FilePreview } from '@/components/tools/file-preview';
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
    /** Keeps only the files at these positions, to try them with another key. */
    onRetry: (indexes: number[]) => void;
}

export function RunPanel({ action, job, problem, onRun, onRetry }: RunPanelProps) {
    const { status, done, total, results, errors } = job;
    const percent = total ? Math.min(100, Math.floor((done / total) * 100)) : 0;
    const blobs = results.flatMap(({ name, blob }) => (blob ? [{ name, blob }] : []));
    const onDisk = results.filter((result) => !result.blob);
    const savedShown = onDisk.slice(0, SHOWN);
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
                    <p className="text-ink" aria-live="polite">
                        {done === 0 ? (
                            'Preparing the key. A passphrase takes a few seconds.'
                        ) : (
                            <span className="tabular-nums">
                                {percent}% · {formatSize(done)} of {formatSize(total)}
                            </span>
                        )}
                    </p>
                    <button type="button" className="btn-secondary" onClick={job.reset}>
                        Cancel
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {errors.length > 0 && (
                <ul role="alert" className="space-y-1.5 text-error-600">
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
                    <ul className="text-ink">
                        {savedShown.map((result) => (
                            <li key={result.name} className="break-all">
                                {result.name}{' '}
                                <span className="text-gray-600 tabular-nums">{formatSize(result.size)}</span>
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
                        <p className="min-w-0 break-all text-ink" aria-live="polite">
                            {blobs[0].name}{' '}
                            <span className="text-gray-600 tabular-nums">{formatSize(blobs[0].blob.size)}</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        onClick={() => save(blobs[0].blob, safeName(baseName(blobs[0].name)))}
                    >
                        <DownloadSimple className="size-5" weight="bold" aria-hidden />
                        Download
                    </button>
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
                <p role="alert" className="text-error-600">
                    {zipError}
                </p>
            )}

            {results.length > 0 ? (
                errors.length > 0 && (
                    <div className="space-y-2">
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => onRetry(errors.map((e) => e.index))}
                        >
                            Try the failed files again
                        </button>
                        {blobs.length > 0 && (
                            <p className="text-gray-600">Download the finished files before trying again.</p>
                        )}
                    </div>
                )
            ) : (
                <div className="space-y-2">
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        disabled={problem !== null}
                        onClick={onRun}
                    >
                        {action}
                    </button>
                    {problem && <p className="text-gray-600">{problem}</p>}
                </div>
            )}
        </div>
    );
}
