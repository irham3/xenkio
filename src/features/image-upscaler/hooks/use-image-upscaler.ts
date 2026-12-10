'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBatch, type BatchJob } from '@/hooks/use-batch';
import { whenCachingReady } from '@/lib/service-worker';
import { encodeMozjpegPixels } from '@/features/image-compressor/lib/mozjpeg';
import { DEFAULT_SETTINGS, UPSCALE_MODELS } from '../constants';
import type { Device, UpscaleModelId, UpscaleSettings, WorkerRequest, WorkerResponse } from '../types';

export interface UpscaledImage {
    blob: Blob;
    url: string;
    /** The original, for the before side of the comparison. */
    sourceUrl: string;
    name: string;
    width: number;
    height: number;
    seconds: number;
    device: Device;
    /** The settings it was made with, to tell when it is out of date. */
    key: string;
}

/** What the worker is doing right now, for the status line. */
export interface Activity {
    fileName: string;
    download?: { loaded: number; total: number };
    tiles?: { done: number; total: number };
    device?: Device;
    note?: string;
}

const EXTENSIONS: Record<UpscaleSettings['format'], string> = {
    'image/png': 'png',
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
};

export const settingsKey = (s: UpscaleSettings) =>
    [
        s.model,
        s.size,
        s.size === 'width' ? s.width : '',
        UPSCALE_MODELS[s.model].denoise ? s.denoise : '',
        s.format,
        s.format === 'image/png' ? '' : s.quality,
    ].join('|');

/** `photo.jpg` → `photo-4x.png`, or `photo-3840px.png` for a target width. */
export function resultName(fileName: string, settings: UpscaleSettings): string {
    const base = fileName.replace(/\.[^/.]+$/, '') || 'image';
    const size = settings.size === 'width' ? `${settings.width}px` : settings.size;
    return `${base}-${size}.${EXTENSIONS[settings.format]}`;
}

async function isModelSaved(model: UpscaleModelId): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
        return Boolean(await caches.match(new URL(UPSCALE_MODELS[model].url, location.href).href));
    } catch {
        return false;
    }
}

type Pending = {
    resolve: (message: Extract<WorkerResponse, { type: 'done' }>) => void;
    reject: (error: Error) => void;
    job: BatchJob;
};

export function useImageUpscaler() {
    const [settings, setSettings] = useState<UpscaleSettings>(DEFAULT_SETTINGS);
    const [activity, setActivity] = useState<Activity | null>(null);
    const [ready, setReady] = useState<Partial<Record<UpscaleModelId, boolean>>>({});
    const workerRef = useRef<Worker | null>(null);
    const pending = useRef(new Map<number, Pending>());
    const nextId = useRef(0);
    const settingsRef = useRef(settings);
    useEffect(() => {
        settingsRef.current = settings;
    }, [settings]);

    useEffect(() => {
        let live = true;
        void Promise.all(
            (Object.keys(UPSCALE_MODELS) as UpscaleModelId[]).map(async (id) => [id, await isModelSaved(id)] as const),
        ).then((entries) => {
            if (live) setReady((current) => ({ ...Object.fromEntries(entries), ...current }));
        });
        return () => {
            live = false;
        };
    }, []);

    const onMessage = useCallback(({ data }: MessageEvent<WorkerResponse>) => {
        const job = pending.current.get(data.id);
        if (!job) return;
        switch (data.type) {
            case 'download':
                setActivity((a) => a && { ...a, download: { loaded: data.loaded, total: data.total } });
                break;
            case 'device':
                setActivity((a) => a && { ...a, download: undefined, device: data.device, note: data.note ?? a.note });
                break;
            case 'tiles':
                setActivity((a) => a && { ...a, download: undefined, tiles: { done: data.done, total: data.total } });
                job.job.report((data.done / data.total) * 100);
                break;
            case 'done':
                pending.current.delete(data.id);
                job.resolve(data);
                break;
            case 'error':
                pending.current.delete(data.id);
                job.reject(data.cancelled ? new DOMException('Cancelled', 'AbortError') : new Error(data.message));
                break;
        }
    }, []);

    const getWorker = useCallback(() => {
        if (!workerRef.current) {
            const worker = new Worker(new URL('../lib/upscaler.worker.ts', import.meta.url), { type: 'module' });
            worker.onmessage = onMessage;
            worker.onerror = () => {
                for (const job of pending.current.values())
                    job.reject(new Error('The upscaler stopped. Reload the page and try again.'));
                pending.current.clear();
                worker.terminate();
                workerRef.current = null;
            };
            workerRef.current = worker;
        }
        return workerRef.current;
    }, [onMessage]);

    useEffect(
        () => () => {
            workerRef.current?.terminate();
            workerRef.current = null;
        },
        [],
    );

    const process = useCallback(
        async (file: File, job: BatchJob): Promise<UpscaledImage> => {
            const current = settingsRef.current;
            const started = performance.now();
            await whenCachingReady();
            job.signal.throwIfAborted();
            const id = nextId.current++;
            const worker = getWorker();
            setActivity({ fileName: file.name });
            const lossy = current.format !== 'image/png';
            const request: WorkerRequest = {
                type: 'run',
                id,
                image: file,
                job: {
                    model: current.model,
                    scale: current.size === '2x' ? 2 : 4,
                    width: current.size === 'width' ? current.width : undefined,
                    denoise: current.denoise,
                },
                format: current.format === 'image/jpeg' ? 'raw' : current.format,
                quality: lossy ? current.quality : 1,
            };
            try {
                const done = await new Promise<Extract<WorkerResponse, { type: 'done' }>>((resolve, reject) => {
                    pending.current.set(id, { resolve, reject, job });
                    job.signal.addEventListener(
                        'abort',
                        () => worker.postMessage({ type: 'cancel', id } satisfies WorkerRequest),
                        {
                            once: true,
                        },
                    );
                    worker.postMessage(request);
                });
                setReady((r) => ({ ...r, [current.model]: true }));
                const blob =
                    done.blob ??
                    new Blob([await encodeMozjpegPixels(done.pixels!, done.width, done.height, current.quality)], {
                        type: 'image/jpeg',
                    });
                return {
                    blob,
                    url: URL.createObjectURL(blob),
                    sourceUrl: URL.createObjectURL(file),
                    name: resultName(file.name, current),
                    width: done.width,
                    height: done.height,
                    seconds: (performance.now() - started) / 1000,
                    device: done.device,
                    key: settingsKey(current),
                };
            } finally {
                setActivity(null);
            }
        },
        [getWorker],
    );

    const widthMissing = settings.size === 'width' && !settings.width;
    const batch = useBatch(process, { concurrency: 1, autoStart: Boolean(ready[settings.model]) && !widthMissing });

    // Object URLs of results that are gone (removed, cleared or replaced) are released.
    const urls = useRef(new Set<string>());
    useEffect(() => {
        const live = new Set(
            batch.items.flatMap((item) => (item.result ? [item.result.url, item.result.sourceUrl] : [])),
        );
        for (const url of urls.current) if (!live.has(url)) URL.revokeObjectURL(url);
        urls.current = live;
    }, [batch.items]);
    useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

    const key = settingsKey(settings);
    const stale = useMemo(() => batch.done.some((item) => item.result?.key !== key), [batch.done, key]);

    return {
        ...batch,
        settings,
        setSettings,
        resetSettings: () => setSettings(DEFAULT_SETTINGS),
        activity,
        modelReady: Boolean(ready[settings.model]),
        stale,
        widthMissing,
    };
}
