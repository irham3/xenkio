import { useCallback, useState } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { EncryptedFileError } from '@/features/merge-pdf/lib/pdf-utils';
import { compressPdf } from '../lib/pdf-compressor-logic';
import { CompressionSettings, CompressionResult } from '../types';
import { DEFAULT_SETTINGS } from '../constants';

function describeError(error: unknown): string {
    if (error instanceof EncryptedFileError) return error.message;
    // Messages thrown by the compressor itself are written for the user.
    if (error instanceof Error && error.message.startsWith('This PDF')) return error.message;
    return 'This PDF could not be read. It may be damaged. Open it in a PDF viewer and save a copy, or run it through Normalize PDF, then try again.';
}

export function usePDFCompressor() {
    const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);

    const process = useCallback(
        async (file: File, { signal, report }: BatchJob): Promise<CompressionResult> => {
            let last = -1;
            try {
                const { blob, missedTarget } = await compressPdf(file, settings, signal, (percent) => {
                    if (percent === last) return;
                    last = percent;
                    report(percent);
                });
                const isSmaller = blob.size < file.size;
                return {
                    originalSize: file.size,
                    compressedSize: isSmaller ? blob.size : file.size,
                    blob: isSmaller ? blob : null,
                    targetMissed: missedTarget,
                };
            } catch (error) {
                if (!signal.aborted) console.error(error);
                throw new Error(describeError(error));
            }
        },
        [settings],
    );

    const batch = useBatch<CompressionResult>(process, { concurrency: 1, autoStart: false });
    const { reset, cancelAll, isBusy } = batch;
    useLeaveGuard(isBusy, cancelAll);

    // A result belongs to the settings that produced it.
    const updateSettings = useCallback(
        (updates: Partial<CompressionSettings>) => {
            setSettings((prev) => ({ ...prev, ...updates }));
            reset();
        },
        [reset],
    );

    return { ...batch, settings, updateSettings };
}
