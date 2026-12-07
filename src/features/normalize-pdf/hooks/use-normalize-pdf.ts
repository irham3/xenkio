import { useCallback } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { normalizePdfFile } from '../lib/normalize-document';
import type { NormalizeOptions } from '../types';

export function useNormalizePdf(options: NormalizeOptions) {
    const process = useCallback(
        (file: File, { signal, report }: BatchJob) => normalizePdfFile(file, options, signal, report),
        [options],
    );
    const batch = useBatch<Blob>(process, { concurrency: 2, autoStart: false });
    useLeaveGuard(batch.isBusy, batch.cancelAll);
    return batch;
}
