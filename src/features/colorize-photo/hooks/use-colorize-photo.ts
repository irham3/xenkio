'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { useDownloads } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { context2d, createCanvas, exportCanvas, isMemoryError, TOO_LARGE, type OutputFormat } from '@/lib/canvas-image';
import { COLOR_CHOICES, COLOR_MODELS, MAX_PIXELS } from '../constants';
import type { ColorModelId, Device, WorkerRequest, WorkerResponse } from '../types';

export interface Source {
    name: string;
    file: File;
    width: number;
    height: number;
    /** The original, for the before side of the comparison. */
    url: string;
}

export interface Result {
    canvas: HTMLCanvasElement;
    url: string;
    model: ColorModelId;
    device: Device;
    seconds: number;
}

export interface Activity {
    download?: { loaded: number; total: number };
    device?: Device;
    note?: string;
}

type Done = Extract<WorkerResponse, { type: 'done' }>;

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

function toCanvas({ pixels, width, height }: Done) {
    const canvas = createCanvas(width, height);
    context2d(canvas).putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
    return canvas;
}

const problemText = (problem: unknown, fallback: string) =>
    isMemoryError(problem) ? TOO_LARGE : problem instanceof Error ? problem.message : fallback;

export function useColorizePhoto() {
    const [source, setSource] = useState<Source | null>(null);
    const [model, setModel] = useState<ColorModelId>('tiny');
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [strength, setStrengthState] = useState(1);
    const [tinting, setTinting] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const workerRef = useRef<Worker | null>(null);
    const abortRef = useRef<(() => void) | null>(null);
    const nextId = useRef(0);
    const wantedStrength = useRef(1);
    const tintBusy = useRef(false);

    const snapshot = useDownloads(COLOR_CHOICES.map((id) => COLOR_MODELS[id].downloadId));
    const modelReady = snapshot.items[COLOR_MODELS[model].downloadId]?.status === 'saved';

    const sourceUrl = source?.url;
    useEffect(
        () => () => {
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        },
        [sourceUrl],
    );
    const resultUrl = result?.url;
    useEffect(
        () => () => {
            if (resultUrl) URL.revokeObjectURL(resultUrl);
        },
        [resultUrl],
    );

    /** Requests waiting for the worker, by id. One message handler serves them all. */
    const pending = useRef(new Map<number, { resolve: (done: Done) => void; reject: (problem: Error) => void }>());

    const stopWorker = useCallback(() => {
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);
    useEffect(() => stopWorker, [stopWorker]);
    const cancel = useCallback(() => abortRef.current?.(), []);

    const getWorker = () => {
        if (workerRef.current) return workerRef.current;
        const worker = new Worker(new URL('../lib/colorize.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = () => {
            stopWorker();
            for (const { reject } of pending.current.values()) {
                reject(new Error('Colouring stopped. Close other tabs and try again.'));
            }
            pending.current.clear();
        };
        worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
            switch (data.type) {
                case 'download':
                    setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                    break;
                case 'device':
                    setActivity(
                        (a) => a && { ...a, download: undefined, device: data.device, note: data.note ?? a.note },
                    );
                    break;
                case 'done':
                    pending.current.get(data.id)?.resolve(data);
                    pending.current.delete(data.id);
                    break;
                case 'error':
                    pending.current
                        .get(data.id)
                        ?.reject(
                            data.cancelled ? new DOMException('Cancelled', 'AbortError') : new Error(data.message),
                        );
                    pending.current.delete(data.id);
                    break;
            }
        };
        workerRef.current = worker;
        return worker;
    };

    const send = (request: Exclude<WorkerRequest, { type: 'cancel' }>, signal?: AbortSignal) =>
        new Promise<Done>((resolve, reject) => {
            const worker = getWorker();
            const abort = () => worker.postMessage({ type: 'cancel', id: request.id } satisfies WorkerRequest);
            signal?.addEventListener('abort', abort, { once: true });
            const settle = () => signal?.removeEventListener('abort', abort);
            pending.current.set(request.id, {
                resolve: (done) => {
                    settle();
                    resolve(done);
                },
                reject: (problem) => {
                    settle();
                    reject(problem);
                },
            });
            worker.postMessage(request);
        });

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                const canvas = await openImage(file);
                const url = await toUrl(canvas);
                setSource({ name: file.name, file, width: canvas.width, height: canvas.height, url });
                setResult(null);
                setStrengthState(1);
                wantedStrength.current = 1;
                setSaved(false);
            } catch (problem) {
                setError(problemText(problem, 'This image could not be opened.'));
            }
        },
        [cancel],
    );

    const colorize = async () => {
        if (!source || activity) return;
        const controller = new AbortController();
        abortRef.current = () => controller.abort();
        const started = performance.now();
        setError('');
        setActivity({});
        try {
            // A retry must not fetch a model that was removed or never downloaded.
            await assertDownloaded(COLOR_MODELS[model].downloadId);
            await whenCachingReady();
            const done = await send(
                { type: 'run', id: nextId.current++, image: source.file, model, strength },
                controller.signal,
            );
            const canvas = toCanvas(done);
            setResult({
                canvas,
                url: await toUrl(canvas),
                model,
                device: done.device,
                seconds: (performance.now() - started) / 1000,
            });
            setSaved(false);
        } catch (problem) {
            if (!controller.signal.aborted) setError(problemText(problem, 'Adding colour failed. Try again.'));
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    /** A new strength mixes the colours already found again; the model does not run. */
    const setStrength = async (value: number) => {
        setStrengthState(value);
        wantedStrength.current = value;
        // Strengths chosen while one is being mixed collapse into the latest.
        if (!result || tintBusy.current) return;
        tintBusy.current = true;
        setTinting(true);
        try {
            for (;;) {
                const target = wantedStrength.current;
                const done = await send({ type: 'tint', id: nextId.current++, strength: target });
                if (wantedStrength.current !== target) continue;
                const canvas = toCanvas(done);
                const url = await toUrl(canvas);
                setResult((now) => now && { ...now, canvas, url });
                setSaved(false);
                break;
            }
        } catch (problem) {
            setError(problemText(problem, TOO_LARGE));
        } finally {
            tintBusy.current = false;
            setTinting(false);
        }
    };

    const exportImage = (format: OutputFormat, quality: number) => {
        if (!result || !source) throw new Error('Add colour to a picture first.');
        return exportCanvas(result.canvas, source.name, 'colour', format, quality);
    };

    return {
        source,
        load,
        model,
        setModel,
        modelReady,
        activity,
        cancel,
        colorize,
        result,
        strength,
        setStrength,
        tinting,
        error,
        unsaved: Boolean(result) && !saved,
        markSaved: () => setSaved(true),
        exportImage,
    };
}
