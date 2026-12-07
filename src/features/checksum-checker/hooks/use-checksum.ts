'use client';

import { useCallback, useState } from 'react';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import type { Checksums } from '../types';
import { computeChecksums } from '../lib/checksum-utils';

const hashFile = (file: File, { signal, report }: BatchJob) => computeChecksums(file, signal, report);

/** Hashes any number of files, two at a time, as soon as they are added. */
export function useChecksum() {
    const batch = useBatch<Checksums>(hashFile, { concurrency: 2 });
    const [expectedHash, setExpectedHash] = useState('');
    const { clear } = batch;

    const reset = useCallback(() => {
        clear();
        setExpectedHash('');
    }, [clear]);

    return { ...batch, expectedHash, setExpectedHash, reset };
}
