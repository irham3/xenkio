'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded, downloads } from '@/lib/downloads';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';
import { ERASE_MODELS, MODEL_SIZE, STRIP_PIXELS } from '../constants';
import type { EraseModelId, OutputFormat, Stroke, WorkerRequest, WorkerResponse } from '../types';
import { isSelected, modelInput, rasterize } from '../lib/draw';
import {
    clearPending,
    EMPTY_HISTORY,
    pendingStrokes,
    push,
    type Entry,
    type History,
    type Patch,
} from '../lib/history';
import { cropFor, expand, featherRadius, groupStrokes, strips, strokeBounds } from '../lib/region';

export interface OpenImage {
    name: string;
    width: number;
    height: number;
    /** The picture being worked on, at full size. */
    canvas: HTMLCanvasElement;
    /** The file as chosen, for the before side of the comparison. */
    originalUrl: string;
}

/** What is happening during an erase. */
export interface Activity {
    area: number;
    areas: number;
    download?: { loaded: number; total: number };
    working?: boolean;
}

const EXTENSIONS: Record<OutputFormat, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' };

const TOO_LARGE =
    'This picture is too large for the memory this browser gives a page. Try a computer, or a smaller copy.';

/** The model could not run. What to try instead depends on which other model is on this device. */
class RunFailure extends Error {}

async function advice(model: EraseModelId) {
    const other: EraseModelId = model === 'best' ? 'quick' : 'best';
    if (await downloads.isDownloaded(`erase-${other}`))
        return `Try the ${ERASE_MODELS[other].label} model, or close other tabs.`;
    return model === 'best'
        ? 'Download the Quick model, which is smaller, or close other tabs.'
        : 'Close other tabs and try again.';
}

const isMemoryError = (problem: unknown) =>
    problem instanceof RangeError || (problem instanceof Error && /memory|allocat/i.test(problem.message));

function context2d(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error(TOO_LARGE);
    return context;
}

/** A canvas of this size, or an error: past a browser's limit it stays blank without complaining. */
function createCanvas(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = context2d(canvas);
    context.fillRect(width - 1, height - 1, 1, 1);
    if (context.getImageData(width - 1, height - 1, 1, 1).data[3] !== 255) throw new Error(TOO_LARGE);
    context.clearRect(width - 1, height - 1, 1, 1);
    return canvas;
}

async function openImage(file: File): Promise<OpenImage> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    const { width, height } = bitmap;
    try {
        const canvas = createCanvas(width, height);
        context2d(canvas).drawImage(bitmap, 0, 0);
        canvas.className = 'absolute inset-0 size-full';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `The picture being edited: ${file.name}`);
        return { name: file.name, width, height, canvas, originalUrl: URL.createObjectURL(file) };
    } catch (problem) {
        throw isMemoryError(problem) ? new Error(TOO_LARGE) : problem;
    } finally {
        bitmap.close();
    }
}

export const lastErase = (history: History) => history.done.findLast((entry) => entry.type === 'erase');

function applyPatches(image: OpenImage, patches: Patch[], side: 'before' | 'after') {
    const context = context2d(image.canvas);
    // Undoing goes back through the areas in reverse, because later crops can overlap earlier ones.
    const ordered = side === 'before' ? [...patches].reverse() : patches;
    for (const patch of ordered) context.putImageData(patch[side], patch.box.x, patch.box.y);
}

export function useObjectEraser() {
    const [image, setImage] = useState<OpenImage | null>(null);
    const [history, setHistory] = useState<History>(EMPTY_HISTORY);
    const [model, setModel] = useState<EraseModelId>('best');
    const [activity, setActivity] = useState<Activity | null>(null);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState<Entry>();
    const modelReady = useDownloaded(`erase-${model}`);
    const workerRef = useRef<Worker | null>(null);
    const abortRef = useRef<(() => void) | null>(null);
    const nextId = useRef(0);

    const originalUrl = image?.originalUrl;
    useEffect(
        () => () => {
            if (originalUrl) URL.revokeObjectURL(originalUrl);
        },
        [originalUrl],
    );

    const stopWorker = useCallback(() => {
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);
    useEffect(() => stopWorker, [stopWorker]);

    /** A run can only be stopped by stopping the worker; the next one starts it again from the saved model. */
    const cancel = useCallback(() => abortRef.current?.(), []);

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                const next = await openImage(file);
                setImage(next);
                setHistory(EMPTY_HISTORY);
                setSaved(undefined);
            } catch (problem) {
                setError(problem instanceof Error ? problem.message : 'This image could not be opened.');
            }
        },
        [cancel],
    );

    const addStroke = useCallback((stroke: Stroke) => setHistory((h) => push(h, { type: 'stroke', stroke })), []);
    const clearPaint = useCallback(() => setHistory(clearPending), []);

    const undo = () => {
        const entry = history.done.at(-1);
        if (!image || activity || !entry) return;
        if (entry.type === 'erase') applyPatches(image, entry.patches, 'before');
        setHistory({ done: history.done.slice(0, -1), undone: [...history.undone, entry] });
    };
    const redo = () => {
        const entry = history.undone.at(-1);
        if (!image || activity || !entry) return;
        if (entry.type === 'erase') applyPatches(image, entry.patches, 'after');
        setHistory({ done: [...history.done, entry], undone: history.undone.slice(0, -1) });
    };

    /** One message to the worker and its answer. Stopping a run means stopping the worker. */
    const ask = (request: WorkerRequest, transfer: Transferable[], signal: AbortSignal) =>
        new Promise<ArrayBuffer | undefined>((resolve, reject) => {
            signal.throwIfAborted();
            const worker = (workerRef.current ??= new Worker(new URL('../lib/eraser.worker.ts', import.meta.url), {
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
                    reject(new RunFailure('The eraser stopped.'));
                });
            worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.id !== request.id) return;
                if (data.type === 'download') {
                    setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                } else if (data.type === 'working') {
                    setActivity((a) => a && { ...a, download: undefined, working: true });
                } else if (data.type === 'done') settle(() => resolve(data.pixels));
                else
                    settle(() =>
                        reject(
                            data.message.startsWith('Could not load')
                                ? new Error(data.message)
                                : new RunFailure(data.message),
                        ),
                    );
            };
            worker.postMessage(request, transfer);
        });

    const erase = async () => {
        const strokes = pendingStrokes(history);
        if (!image || activity || strokes.length === 0) return;
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        setError('');
        // Areas come from what was added; subtractions only trim them, in the order they were made.
        const added = strokes.filter((s) => !s.subtract);
        const groups = groupStrokes(added.map((s) => strokeBounds(s, image.width, image.height)));
        const patches: Patch[] = [];
        setActivity({ area: 1, areas: groups.length });
        try {
            await assertDownloaded(`erase-${model}`);
            await whenCachingReady();
            const context = context2d(image.canvas);
            for (const [index, group] of groups.entries()) {
                setActivity({ area: index + 1, areas: groups.length });
                const crop = cropFor(group.box, image.width, image.height);
                if (crop.width === 0 || crop.height === 0) continue;
                const mine = new Set(group.strokes.map((i) => added[i]));
                const own = strokes.filter((s) => s.subtract || mine.has(s));
                if (!isSelected(own, group.box, MODEL_SIZE)) continue;
                const radius = featherRadius(crop.width, crop.height);
                const input = modelInput(image.canvas, crop, strokes, 2 * radius, MODEL_SIZE);
                await ask(
                    { type: 'fill', id: nextId.current++, model, ...input },
                    [input.image, input.hole],
                    controller.signal,
                );
                // Only the paint and its soft edge can change, so only that much is read, blended and kept.
                const target = expand(group.box, 2 * radius, image.width, image.height);
                for (const strip of strips(target, STRIP_PIXELS)) {
                    const padded = expand(strip, 2 * radius, image.width, image.height);
                    const before = context.getImageData(strip.x, strip.y, strip.width, strip.height);
                    const pixels = before.data.slice().buffer;
                    const paint = rasterize(own, padded).buffer as ArrayBuffer;
                    const result = await ask(
                        { type: 'blend', id: nextId.current++, crop, strip, padded, radius, pixels, paint },
                        [pixels, paint],
                        controller.signal,
                    );
                    const after = new ImageData(new Uint8ClampedArray(result!), strip.width, strip.height);
                    context.putImageData(after, strip.x, strip.y);
                    patches.push({ box: strip, before, after });
                }
            }
            if (patches.length === 0) {
                setError('Nothing is selected: everything marked was subtracted again.');
                return;
            }
            setHistory((h) => push(h, { type: 'erase', patches }));
        } catch (problem) {
            // All or nothing: areas already filled go back, and the paint stays for another try.
            applyPatches(image, patches, 'before');
            if (!controller.signal.aborted) {
                setError(
                    isMemoryError(problem) && !(problem instanceof RunFailure)
                        ? TOO_LARGE
                        : problem instanceof RunFailure
                          ? `${problem.message} ${await advice(model)}`
                          : problem instanceof Error
                            ? problem.message
                            : 'Erasing failed. Try again.',
                );
            }
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    const exportImage = async (format: OutputFormat, quality: number): Promise<{ blob: Blob; name: string }> => {
        if (!image) throw new Error('Choose an image first.');
        const name = `${image.name.replace(/\.[^/.]+$/, '') || 'image'}-erased.${EXTENSIONS[format]}`;
        let blob: Blob;
        if (format === 'image/jpeg') {
            // JPEG has no transparency: see-through pixels are laid on white, as other tools here do.
            const flat = createCanvas(image.width, image.height);
            const context = context2d(flat);
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, image.width, image.height);
            context.drawImage(image.canvas, 0, 0);
            const { data } = context.getImageData(0, 0, image.width, image.height);
            const bytes = await encodeMozjpegPixels(data.buffer, image.width, image.height, quality);
            blob = new Blob([bytes], { type: format });
        } else {
            const encoded = await new Promise<Blob | null>((done) => image.canvas.toBlob(done, format, quality));
            if (encoded?.type !== format) {
                throw new Error(encoded ? 'This browser cannot save that format. Choose PNG or JPEG.' : TOO_LARGE);
            }
            blob = encoded;
        }
        return { blob, name };
    };

    const erased = lastErase(history);
    return {
        image,
        load,
        history,
        pending: pendingStrokes(history),
        addStroke,
        clearPaint,
        undo,
        redo,
        canUndo: history.done.length > 0,
        canRedo: history.undone.length > 0,
        erase,
        cancel,
        activity,
        error,
        model,
        setModel,
        modelReady,
        hasErased: Boolean(erased),
        unsaved: Boolean(erased) && erased !== saved,
        markSaved: () => setSaved(erased),
        exportImage,
    };
}
