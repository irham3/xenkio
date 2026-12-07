import { useCallback } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useBatch } from '@/hooks/use-batch';
import { processPdfSecurity } from '../lib/pdf-security';
import type { SecurityOptions } from '../types';

export function useProtectUnlock(options: SecurityOptions) {
    const process = useCallback((file: File) => processPdfSecurity(file, options), [options]);
    const batch = useBatch<Blob>(process, { concurrency: 2, autoStart: false });
    useLeaveGuard(batch.isBusy, batch.cancelAll);
    return batch;
}
