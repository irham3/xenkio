'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { DETAILS, EXTEND_MODEL, MAX_OUTPUT_PIXELS } from '../constants';
import type { Detail, Sides, WorkCanvas, WorkerRequest, WorkerResponse } from '../types';
import { guideScale, outputSize, stepsFor, stretchEdges, workScale } from '../lib/plan';

export interface Source {
    name: string;
    width: number;
    height: number;
    canvas: HTMLCanvasElement;
    /** A preview of the picture for the frame editor. */
    url: string;
}

export interface Result {
    canvas: HTMLCanvasElement;
    /** The picture in its new frame with the new area empty, and the finished one, for the comparison. */
    beforeUrl: string;
    afterUrl: string;
}

export interface Activity {
    download?: { loaded: number; total: number };
    /** Share of the new area drawn, 0 to 1, over all steps. */
    done: number;
    /** Large extensions are made in several smaller steps. */
    step: number;
    steps: number;
}

const toUrl = (canvas: HTMLCanvasElement) =>
    new Promise<string>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error(TOO_LARGE)))),
    );

async function canvasFromFile(file: File) {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    try {
        const canvas = createCanvas(bitmap.width, bitmap.height);
        context2d(canvas).drawImage(bitmap, 0, 0);
        return canvas;
    } finally {
        bitmap.close();
    }
}

/**
 * Lays the picture over the upscaled new area with a soft edge on each side that grew, so the sharp
 * original meets the softer generated pixels without a visible line.
 */
function compose(source: HTMLCanvasElement, work: HTMLCanvasElement, sides: Sides, scale: number) {
    const { width, height } = outputSize(source.width, source.height, sides);
    const output = createCanvas(width, height);
    const context = context2d(output);
    context.imageSmoothingQuality = 'high';
    context.drawImage(work, 0, 0, width, height);
    const picture = createCanvas(source.width, source.height);
    const layer = context2d(picture);
    layer.drawImage(source, 0, 0);
    layer.globalCompositeOperation = 'destination-in';
    const feather = Math.min(32, Math.max(2, Math.round(2 / scale)));
    const fades: [keyof Sides, number, number, number, number][] = [
        ['left', 0, 0, feather, 0],
        ['right', source.width, 0, source.width - feather, 0],
        ['top', 0, 0, 0, feather],
        ['bottom', 0, source.height, 0, source.height - feather],
    ];
    for (const [side, x0, y0, x1, y1] of fades) {
        if (!sides[side]) continue;
        const gradient = layer.createLinearGradient(x0, y0, x1, y1);
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, 'rgba(0,0,0,1)');
        layer.fillStyle = gradient;
        layer.fillRect(0, 0, source.width, source.height);
    }
    context.drawImage(picture, sides.left, sides.top);
    return output;
}

/**
 * The picture placed in its new frame at `scale`, with the empty part started from the nearest edge colours.
 * The outermost row of the picture is blended with the empty canvas when scaled, so it counts as new.
 */
function workCanvas(source: HTMLCanvasElement, sides: Sides, scale: number) {
    const size = outputSize(source.width, source.height, sides);
    const width = Math.round(size.width * scale);
    const height = Math.round(size.height * scale);
    const box = {
        x: Math.round(sides.left * scale),
        y: Math.round(sides.top * scale),
        right: Math.round((sides.left + source.width) * scale),
        bottom: Math.round((sides.top + source.height) * scale),
    };
    const canvas = createCanvas(width, height);
    const context = context2d(canvas);
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, box.x, box.y, box.right - box.x, box.bottom - box.y);
    const known = new Uint8Array(width * height);
    const inset = (side: keyof Sides) => (sides[side] ? 1 : 0);
    for (let y = box.y + inset('top'); y < box.bottom - inset('bottom'); y++) {
        known.fill(1, y * width + box.x + inset('left'), y * width + box.right - inset('right'));
    }
    const { data } = context.getImageData(0, 0, width, height);
    stretchEdges(data, width, height, box);
    return { canvas, work: { width, height, pixels: data.buffer, known: known.buffer } satisfies WorkCanvas };
}

export function useExtendPhoto() {
    const [source, setSource] = useState<Source | null>(null);
    const [detail, setDetail] = useState<Detail>('standard');
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const modelReady = useDownloaded(`erase-${EXTEND_MODEL}`);
    const workerRef = useRef<Worker | null>(null);
    const abortRef = useRef<(() => void) | null>(null);
    const nextId = useRef(0);

    const sourceUrl = source?.url;
    useEffect(
        () => () => {
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        },
        [sourceUrl],
    );
    useEffect(
        () => () => {
            if (result) {
                URL.revokeObjectURL(result.beforeUrl);
                URL.revokeObjectURL(result.afterUrl);
            }
        },
        [result],
    );

    const stopWorker = useCallback(() => {
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);
    useEffect(() => stopWorker, [stopWorker]);
    const cancel = useCallback(() => abortRef.current?.(), []);

    const adopt = useCallback(async (canvas: HTMLCanvasElement, name: string) => {
        const url = await toUrl(canvas);
        setSource({ name, width: canvas.width, height: canvas.height, canvas, url });
        setResult(null);
        setSaved(false);
    }, []);

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                await adopt(await canvasFromFile(file), file.name);
            } catch (problem) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'This image could not be opened.',
                );
            }
        },
        [cancel, adopt],
    );

    /** Starts again from the finished picture, to grow it further. */
    const continueFromResult = () => {
        if (result && source) void adopt(result.canvas, source.name);
    };

    const run = (request: WorkerRequest, signal: AbortSignal, onProgress: (done: number) => void) =>
        new Promise<ArrayBuffer>((resolve, reject) => {
            const worker = (workerRef.current ??= new Worker(new URL('../lib/extend.worker.ts', import.meta.url), {
                type: 'module',
            }));
            const abort = () => {
                stopWorker();
                reject(signal.reason);
            };
            signal.addEventListener('abort', abort, { once: true });
            const settle = (finish: () => void) => {
                signal.removeEventListener('abort', abort);
                finish();
            };
            worker.onerror = () =>
                settle(() => {
                    stopWorker();
                    reject(new Error('Extending stopped. Close other tabs and try again.'));
                });
            worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.id !== request.id) return;
                if (data.type === 'download') {
                    setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                } else if (data.type === 'progress') onProgress(data.done);
                else if (data.type === 'done') settle(() => resolve(data.pixels));
                else settle(() => reject(new Error(data.message)));
            };
            const { fine, coarse } = request;
            worker.postMessage(request, [fine.pixels, fine.known, coarse.pixels, coarse.known]);
        });

    const extend = async (sides: Sides) => {
        if (!source || activity) return;
        const size = outputSize(source.width, source.height, sides);
        if (size.width === source.width && size.height === source.height) return;
        if (size.width * size.height > MAX_OUTPUT_PIXELS) {
            setError('The new picture would be too large. Choose a smaller frame, or shrink the picture first.');
            return;
        }
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        const steps = stepsFor(source.width, source.height, sides);
        setError('');
        setActivity({ done: 0, step: 1, steps: steps.length });
        try {
            await assertDownloaded(`erase-${EXTEND_MODEL}`);
            await whenCachingReady();
            let picture = source.canvas;
            for (const [index, step] of steps.entries()) {
                const next = outputSize(picture.width, picture.height, step);
                const scale = workScale(next.width, next.height, DETAILS[detail].longSide);
                const fine = workCanvas(picture, step, scale);
                const coarse = workCanvas(picture, step, guideScale(next.width, next.height));
                const answer = await run(
                    { type: 'extend', id: nextId.current++, fine: fine.work, coarse: coarse.work },
                    controller.signal,
                    (done) =>
                        setActivity({ done: (index + done) / steps.length, step: index + 1, steps: steps.length }),
                );
                const { width, height } = fine.work;
                context2d(fine.canvas).putImageData(new ImageData(new Uint8ClampedArray(answer), width, height), 0, 0);
                picture = compose(picture, fine.canvas, step, scale);
            }
            const before = createCanvas(size.width, size.height);
            context2d(before).drawImage(source.canvas, sides.left, sides.top);
            setResult({ canvas: picture, beforeUrl: await toUrl(before), afterUrl: await toUrl(picture) });
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) {
                setError(
                    isMemoryError(problem)
                        ? TOO_LARGE
                        : problem instanceof Error
                          ? problem.message
                          : 'Extending failed. Try again.',
                );
            }
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        if (!result || !source) throw new Error('Extend a picture first.');
        return exportCanvas(result.canvas, source.name, 'extended', format, quality);
    };

    return {
        source,
        load,
        detail,
        setDetail,
        modelReady,
        activity,
        cancel,
        extend,
        result,
        continueFromResult,
        error,
        unsaved: Boolean(result) && !saved,
        markSaved: () => setSaved(true),
        exportImage,
    };
}
