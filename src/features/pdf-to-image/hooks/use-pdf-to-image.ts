import { useCallback } from 'react';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { useLeaveGuard } from '@/lib/leave-guard';
import { ConversionOptions, ConversionResult } from '../types';
import { convertPdfToImages } from '../lib/pdf-image-converter';

export function usePdfToImage(options: ConversionOptions) {
    const process = useCallback(
        (file: File, { signal, report }: BatchJob): Promise<ConversionResult> =>
            convertPdfToImages(file, options, report, signal),
        [options],
    );
    const batch = useBatch<ConversionResult>(process, { concurrency: 1, autoStart: false });
    useLeaveGuard(batch.isBusy, batch.cancelAll);
    return batch;
}
