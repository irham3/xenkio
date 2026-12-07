import { useCallback, useRef } from 'react';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { createFileMemo } from '@/lib/remember-by-file';
import { convertToGif, type GifResult, type GifSettings } from '../lib/convert';

/** A queue of videos turned into GIFs one after another with the settings in force when each one starts. */
export function useVideoToGif(settings: GifSettings) {
    const memoRef = useRef(createFileMemo<GifResult>());
    const convert = useCallback(
        (file: File, job: BatchJob) =>
            memoRef.current.run(file, JSON.stringify(settings), () => convertToGif(file, settings, job)),
        [settings],
    );
    return useBatch<GifResult>(convert, { concurrency: 1, autoStart: false });
}
