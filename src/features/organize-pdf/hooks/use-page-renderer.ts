import { useCallback, useEffect, useRef } from 'react';
import { BLANK_CHECK_WIDTH, inkCoverage } from '../lib/blank';
import { canvasToUrl, renderPage } from '../lib/render';
import { OrganizeFile } from '../types';

/** Thumbnail width in pixels; small on purpose so long documents stay light. */
const THUMBNAIL_WIDTH = 220;

export const keyOf = (fileId: string, pageIndex: number) => `${fileId}:${pageIndex}`;

/**
 * Renders page thumbnails and measures ink for blank-page detection. Results are cached
 * per source page, so duplicates and undo never render twice. Everything in flight is
 * cancelled and every object URL revoked on unmount.
 */
export function usePageRenderer(files: OrganizeFile[]) {
    const filesRef = useRef(files);
    const thumbnails = useRef(new Map<string, Promise<string>>());
    const coverage = useRef(new Map<string, number>());
    const lifetime = useRef(new AbortController());

    useEffect(() => {
        filesRef.current = files;
    }, [files]);

    /** Stops every render and frees every thumbnail, for "Clear all" and unmount. */
    const reset = useCallback(() => {
        lifetime.current.abort();
        lifetime.current = new AbortController();
        for (const url of thumbnails.current.values()) void url.then(URL.revokeObjectURL, () => undefined);
        thumbnails.current.clear();
        coverage.current.clear();
    }, []);

    useEffect(() => reset, [reset]);

    const thumbnail = useCallback((fileId: string, pageIndex: number): Promise<string> => {
        const key = keyOf(fileId, pageIndex);
        const cached = thumbnails.current.get(key);
        if (cached) return cached;
        const document = filesRef.current.find((file) => file.id === fileId)?.preview?.document;
        if (!document) return Promise.reject(new Error('No preview for this file.'));

        // Shared by every copy of the page on the board, so it runs until done or reset.
        const request = renderPage(document, pageIndex, THUMBNAIL_WIDTH, lifetime.current.signal).then(canvasToUrl);
        thumbnails.current.set(key, request);
        request.catch(() => thumbnails.current.delete(key));
        return request;
    }, []);

    /** Ink coverage (0 to 1) of each source page, rendered small. Calls `onProgress` with 0 to 1. */
    const measureInk = useCallback(
        async (
            pages: { fileId: string; pageIndex: number }[],
            signal: AbortSignal,
            onProgress: (done: number) => void,
        ): Promise<Map<string, number>> => {
            const result = new Map<string, number>();
            for (const [i, { fileId, pageIndex }] of pages.entries()) {
                signal.throwIfAborted();
                const key = keyOf(fileId, pageIndex);
                let value = coverage.current.get(key);
                if (value === undefined) {
                    const document = filesRef.current.find((file) => file.id === fileId)?.preview?.document;
                    if (!document) continue;
                    const canvas = await renderPage(document, pageIndex, BLANK_CHECK_WIDTH, signal, {
                        willReadFrequently: true,
                    });
                    const context = canvas.getContext('2d', { willReadFrequently: true });
                    if (!context) continue;
                    value = inkCoverage(context.getImageData(0, 0, canvas.width, canvas.height).data);
                    canvas.width = 0;
                    canvas.height = 0;
                    coverage.current.set(key, value);
                }
                result.set(key, value);
                onProgress((i + 1) / pages.length);
            }
            return result;
        },
        [],
    );

    return { thumbnail, measureInk, reset };
}
