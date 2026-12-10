'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { whenCachingReady } from '@/lib/service-worker';
import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';
import { ERASE_MODELS, MAX_IMAGE_PIXELS, MAX_IMAGE_SIDE } from '../constants';
import type { EraseModelId, OutputFormat, Stroke, WorkerRequest, WorkerResponse } from '../types';
import { rasterize } from '../lib/draw';
import {
    clearPending,
    EMPTY_HISTORY,
    pendingStrokes,
    push,
    type Entry,
    type History,
    type Patch,
} from '../lib/history';
import { cropFor, groupStrokes, strokeBounds } from '../lib/region';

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

function context2d(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot open a picture this large. Try a smaller one.');
    return context;
}

async function openImage(file: File): Promise<OpenImage> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error('This file could not be opened as an image. Try a PNG, JPEG or WebP file.');
    }
    const { width, height } = bitmap;
    if (width * height > MAX_IMAGE_PIXELS || Math.max(width, height) > MAX_IMAGE_SIDE) {
        bitmap.close();
        throw new Error(
            `This image is ${width} × ${height}. The eraser handles up to ${MAX_IMAGE_PIXELS / 1e6} megapixels; resize it first.`,
        );
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    context2d(canvas).drawImage(bitmap, 0, 0);
    canvas.className = 'absolute inset-0 size-full';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `The picture being edited: ${file.name}`);
    bitmap.close();
    return { name: file.name, width, height, canvas, originalUrl: URL.createObjectURL(file) };
}

export async function isModelSaved(model: EraseModelId): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
        return Boolean(await caches.match(new URL(ERASE_MODELS[model].url, location.href).href));
    } catch {
        return false;
    }
}

const lastErase = (history: History) => history.done.findLast((entry) => entry.type === 'erase');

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
    const [ready, setReady] = useState<Partial<Record<EraseModelId, boolean>>>({});
    const [activity, setActivity] = useState<Activity | null>(null);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState<Entry>();
    const workerRef = useRef<Worker | null>(null);
    const abortRef = useRef<(() => void) | null>(null);
    const nextId = useRef(0);

    useEffect(() => {
        void Promise.all(
            (Object.keys(ERASE_MODELS) as EraseModelId[]).map(async (id) => [id, await isModelSaved(id)] as const),
        ).then((entries) => setReady((current) => ({ ...Object.fromEntries(entries), ...current })));
    }, []);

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

    const fill = (request: Omit<Extract<WorkerRequest, { type: 'run' }>, 'type' | 'id'>, signal: AbortSignal) =>
        new Promise<ArrayBuffer>((resolve, reject) => {
            signal.throwIfAborted();
            const worker = (workerRef.current ??= new Worker(new URL('../lib/eraser.worker.ts', import.meta.url), {
                type: 'module',
            }));
            const id = nextId.current++;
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
                    reject(new Error('The eraser stopped. Try the Quick model, or a smaller image.'));
                });
            worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
                if (data.id !== id) return;
                if (data.type === 'download') {
                    setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                } else if (data.type === 'working') {
                    setActivity((a) => a && { ...a, download: undefined, working: true });
                } else if (data.type === 'done') settle(() => resolve(data.pixels));
                else settle(() => reject(new Error(data.message)));
            };
            worker.postMessage({ type: 'run', id, ...request } satisfies WorkerRequest, [
                request.pixels,
                request.paint,
                request.allPaint,
            ]);
        });

    const erase = async () => {
        const strokes = pendingStrokes(history);
        if (!image || activity || strokes.length === 0) return;
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        setError('');
        const groups = groupStrokes(strokes.map((s) => strokeBounds(s, image.width, image.height)));
        const patches: Patch[] = [];
        setActivity({ area: 1, areas: groups.length });
        try {
            await whenCachingReady();
            const context = context2d(image.canvas);
            for (const [index, group] of groups.entries()) {
                setActivity({ area: index + 1, areas: groups.length });
                const box = cropFor(group.box, image.width, image.height);
                if (box.width === 0 || box.height === 0) continue;
                const before = context.getImageData(box.x, box.y, box.width, box.height);
                const own = group.strokes.map((i) => strokes[i]);
                const result = await fill(
                    {
                        model,
                        width: box.width,
                        height: box.height,
                        pixels: before.data.slice().buffer,
                        paint: rasterize(own, box).buffer as ArrayBuffer,
                        allPaint: rasterize(strokes, box).buffer as ArrayBuffer,
                    },
                    controller.signal,
                );
                const after = new ImageData(new Uint8ClampedArray(result), box.width, box.height);
                context.putImageData(after, box.x, box.y);
                patches.push({ box, before, after });
            }
            setHistory((h) => push(h, { type: 'erase', patches }));
            setReady((r) => ({ ...r, [model]: true }));
        } catch (problem) {
            // All or nothing: areas already filled go back, and the paint stays for another try.
            applyPatches(image, patches, 'before');
            if (!controller.signal.aborted) {
                setError(problem instanceof Error ? problem.message : 'Erasing failed. Try again.');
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
            const flat = document.createElement('canvas');
            flat.width = image.width;
            flat.height = image.height;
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
                throw new Error('This browser cannot save that format. Choose PNG or JPEG.');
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
        modelReady: Boolean(ready[model]),
        hasErased: Boolean(erased),
        unsaved: Boolean(erased) && erased !== saved,
        markSaved: () => setSaved(erased),
        exportImage,
    };
}
