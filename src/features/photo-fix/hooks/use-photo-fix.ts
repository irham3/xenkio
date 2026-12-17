'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { FIX_ORDER, FIXES, MAX_PIXELS } from '../constants';
import type { Device, FixId, WorkerRequest, WorkerResponse } from '../types';

export interface Source {
    name: string;
    file: File;
    width: number;
    height: number;
    canvas: HTMLCanvasElement;
    /** The original, for the before side of the comparison. */
    url: string;
}

export interface Result {
    /** The picture exactly as the model made it, before any of the original is mixed back in. */
    restored: HTMLCanvasElement;
    fixes: FixId[];
    device: Device;
    seconds: number;
}

/** The picture shown and saved: the model's result with `amount` of it over the original. */
export interface Shown {
    canvas: HTMLCanvasElement;
    url: string;
}

export interface Activity {
    download?: { loaded: number; total: number };
    /** The fix being applied, and its place among those chosen. */
    fix?: FixId;
    stage: number;
    stages: number;
    /** Share of the tiles of this fix that are done, 0 to 1. */
    done: number;
    device?: Device;
    note?: string;
}

const toUrl = (canvas: HTMLCanvasElement) =>
    new Promise<string>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error(TOO_LARGE)))),
    );

async function openImage(file: File): Promise<HTMLCanvasElement> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        if (bitmap.width * bitmap.height > MAX_PIXELS) {
            const mp = Math.round((bitmap.width * bitmap.height) / 1e6);
            throw new Error(`This picture is ${mp} MP. Shrink it below ${MAX_PIXELS / 1e6} MP first.`);
        }
        const canvas = createCanvas(bitmap.width, bitmap.height);
        context2d(canvas).drawImage(bitmap, 0, 0);
        return canvas;
    } finally {
        bitmap.close();
    }
}

/** The original with `amount` (0 to 1) of the restored picture laid over it. */
function mix(source: HTMLCanvasElement, restored: HTMLCanvasElement, amount: number) {
    if (amount >= 1) return restored;
    const canvas = createCanvas(source.width, source.height);
    const context = context2d(canvas);
    context.drawImage(source, 0, 0);
    context.globalAlpha = amount;
    context.drawImage(restored, 0, 0);
    return canvas;
}

const problemText = (problem: unknown, fallback: string) =>
    isMemoryError(problem) ? TOO_LARGE : problem instanceof Error ? problem.message : fallback;

export function usePhotoFix() {
    const [source, setSource] = useState<Source | null>(null);
    const [fixes, setFixes] = useState<FixId[]>(['deblur']);
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [amount, setAmount] = useState(1);
    const [shown, setShown] = useState<Shown | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const workerRef = useRef<Worker | null>(null);
    const abortRef = useRef<(() => void) | null>(null);
    const nextId = useRef(0);

    const ids = FIX_ORDER.map((fix) => FIXES[fix].downloadId);
    const snapshot = useDownloads(ids);
    const modelsReady = fixes.every((fix) => snapshot.items[FIXES[fix].downloadId]?.status === 'saved');

    const sourceUrl = source?.url;
    useEffect(
        () => () => {
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        },
        [sourceUrl],
    );
    const shownUrl = shown?.url;
    useEffect(
        () => () => {
            if (shownUrl) URL.revokeObjectURL(shownUrl);
        },
        [shownUrl],
    );

    // Mixing the original back in needs no model run, so the slider answers at once.
    useEffect(() => {
        if (!source || !result) return;
        let current = true;
        const canvas = mix(source.canvas, result.restored, amount);
        toUrl(canvas)
            .then((url) => {
                if (current) setShown({ canvas, url });
                else URL.revokeObjectURL(url);
            })
            .catch((problem: unknown) => {
                if (current) setError(problemText(problem, TOO_LARGE));
            });
        return () => {
            current = false;
        };
    }, [source, result, amount]);

    const stopWorker = useCallback(() => {
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);
    useEffect(() => stopWorker, [stopWorker]);
    const cancel = useCallback(() => abortRef.current?.(), []);

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                const canvas = await openImage(file);
                const url = await toUrl(canvas);
                setSource({ name: file.name, file, width: canvas.width, height: canvas.height, canvas, url });
                setResult(null);
                setShown(null);
                setAmount(1);
                setSaved(false);
            } catch (problem) {
                setError(problemText(problem, 'This image could not be opened.'));
            }
        },
        [cancel],
    );

    const toggle = (fix: FixId) =>
        setFixes((now) => (now.includes(fix) ? now.filter((id) => id !== fix) : [...now, fix]));

    const run = (request: Extract<WorkerRequest, { type: 'run' }>, signal: AbortSignal, stages: FixId[]) =>
        new Promise<Extract<WorkerResponse, { type: 'done' }>>((resolve, reject) => {
            const worker = (workerRef.current ??= new Worker(new URL('../lib/photo-fix.worker.ts', import.meta.url), {
                type: 'module',
            }));
            const abort = () => {
                worker.postMessage({ type: 'cancel', id: request.id } satisfies WorkerRequest);
                signal.removeEventListener('abort', abort);
            };
            signal.addEventListener('abort', abort, { once: true });
            const settle = (finish: () => void) => {
                signal.removeEventListener('abort', abort);
                finish();
            };
            worker.onerror = () =>
                settle(() => {
                    stopWorker();
                    reject(new Error('Fixing stopped. Close other tabs and try again.'));
                });
            worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.id !== request.id) return;
                switch (data.type) {
                    case 'download':
                        setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                        break;
                    case 'device':
                        setActivity(
                            (a) => a && { ...a, download: undefined, device: data.device, note: data.note ?? a.note },
                        );
                        break;
                    case 'progress':
                        setActivity(
                            (a) =>
                                a && {
                                    ...a,
                                    download: undefined,
                                    fix: data.fix,
                                    stage: stages.indexOf(data.fix) + 1,
                                    done: data.done,
                                },
                        );
                        break;
                    case 'done':
                        settle(() => resolve(data));
                        break;
                    case 'error':
                        settle(() =>
                            reject(
                                data.cancelled ? new DOMException('Cancelled', 'AbortError') : new Error(data.message),
                            ),
                        );
                        break;
                }
            };
            worker.postMessage(request);
        });

    const fix = async () => {
        if (!source || activity || fixes.length === 0) return;
        const stages = FIX_ORDER.filter((id) => fixes.includes(id));
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        const started = performance.now();
        setError('');
        setActivity({ stage: 1, stages: stages.length, done: 0 });
        try {
            // A retry must not fetch a model that was removed or never downloaded.
            for (const id of stages) await assertDownloaded(FIXES[id].downloadId);
            await whenCachingReady();
            const done = await run(
                { type: 'run', id: nextId.current++, image: source.file, fixes: stages },
                controller.signal,
                stages,
            );
            const restored = createCanvas(done.width, done.height);
            context2d(restored).putImageData(
                new ImageData(new Uint8ClampedArray(done.pixels), done.width, done.height),
                0,
                0,
            );
            setResult({ restored, fixes: stages, device: done.device, seconds: (performance.now() - started) / 1000 });
            setAmount(1);
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) setError(problemText(problem, 'Fixing failed. Try again.'));
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        if (!shown || !source) throw new Error('Fix a picture first.');
        return exportCanvas(shown.canvas, source.name, 'fixed', format, quality);
    };

    return {
        source,
        load,
        fixes,
        toggle,
        modelsReady,
        activity,
        cancel,
        fix,
        result,
        amount,
        setAmount,
        shown,
        error,
        unsaved: Boolean(result) && !saved,
        markSaved: () => setSaved(true),
        exportImage,
    };
}
