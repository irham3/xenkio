'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { downloads } from '@/lib/downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { ENGINE_CACHE_NAME, MODEL_SPECS } from '../constants';
import {
    decodeAudioViaWebAudio,
    extractAudioViaFFmpeg,
    isVideoFile,
    probeMediaDuration,
    remuxVideoWithAudio,
} from '../lib/media';
import { validateTrimRange } from '../lib/trim';
import { encodeWav, mixChannels } from '../lib/wav';
import type {
    AbMode,
    BackendMode,
    ExportFormat,
    MusicRemoverModelId,
    QueueItem,
    SeparationResult,
    TrimRange,
    WorkerRequest,
    WorkerResponse,
} from '../types';

function formatElapsed(ms: number): string {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatEta(sec: number): string {
    if (!Number.isFinite(sec) || sec <= 0) return '';
    const totalSec = Math.round(sec);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return ` · ETA ~${m > 0 ? `${m}m ` : ''}${s}s`;
}

function triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 2000);
}

export function useMusicRemover() {
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [modelId, setModelId] = useState<MusicRemoverModelId>('kimvocal_fp16');
    const [backend, setBackend] = useState<BackendMode>('wasm');
    const [cachedModels, setCachedModels] = useState<Record<string, boolean>>({});

    const [trimStart, setTrimStart] = useState('');
    const [trimEnd, setTrimEnd] = useState('');

    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState('');
    const [elapsedText, setElapsedText] = useState('');
    const [errorText, setErrorText] = useState<string | null>(null);

    const [activeResult, setActiveResult] = useState<SeparationResult | null>(null);
    const [abMode, setAbMode] = useState<AbMode>('clean');
    const [strength, setStrength] = useState(100);
    const [exportFormat, setExportFormat] = useState<ExportFormat>('wav');
    const [isExporting, setIsExporting] = useState(false);

    const workerRef = useRef<Worker | null>(null);
    const cancelledRef = useRef(false);
    const startTimeRef = useRef<number | null>(null);
    const timerRef = useRef<number | null>(null);

    const activeItem = activeIndex >= 0 ? (queue[activeIndex] ?? null) : null;

    const readCachedModels = useCallback(async (): Promise<Record<string, boolean>> => {
        const entries: Record<string, boolean> = { gtcrn: true };
        if (typeof caches === 'undefined') return entries;
        try {
            const cache = await caches.open(ENGINE_CACHE_NAME);
            for (const spec of Object.values(MODEL_SPECS)) {
                if (!spec.localPath) {
                    const key = spec.cacheKey ?? spec.url;
                    if (key) {
                        const hit = await cache.match(key);
                        entries[spec.id] = Boolean(hit);
                    }
                }
            }
        } catch {
            // Ignore cache inspection errors.
        }
        return entries;
    }, []);

    const refreshCachedModels = useCallback(async () => {
        const entries = await readCachedModels();
        setCachedModels(entries);
    }, [readCachedModels]);

    useEffect(() => {
        let active = true;
        void readCachedModels().then((entries) => {
            if (active) setCachedModels(entries);
        });
        return () => {
            active = false;
        };
    }, [readCachedModels]);

    useEffect(() => {
        return () => {
            workerRef.current?.terminate();
            if (timerRef.current) window.clearInterval(timerRef.current);
        };
    }, []);

    const stopTimer = useCallback(() => {
        if (timerRef.current) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const startTimer = useCallback(() => {
        stopTimer();
        startTimeRef.current = performance.now();
        setElapsedText('Elapsed: 00:00');
        timerRef.current = window.setInterval(() => {
            if (startTimeRef.current !== null) {
                setElapsedText(`Elapsed: ${formatElapsed(performance.now() - startTimeRef.current)}`);
            }
        }, 500);
    }, [stopTimer]);

    const trimValidation = useMemo(
        () => validateTrimRange(trimStart, trimEnd, activeItem?.durationSec ?? null),
        [trimStart, trimEnd, activeItem?.durationSec],
    );

    const addFiles = useCallback(
        (files: File[], append = false) => {
            if (files.length === 0) return;
            setErrorText(null);

            const newItems: QueueItem[] = files.map((file) => ({
                id: crypto.randomUUID(),
                file,
                status: 'idle',
                progress: 0,
                statusText: 'Queued',
                durationSec: null,
                result: null,
            }));

            setQueue((prev) => {
                const base = append ? prev : [];
                const filtered = newItems.filter(
                    (item) =>
                        !base.some(
                            (existing) =>
                                existing.file.name === item.file.name && existing.file.size === item.file.size,
                        ),
                );
                const next = [...base, ...filtered];
                if (!append || activeIndex < 0) {
                    const first = next[0];
                    if (first) {
                        setActiveIndex(0);
                        setActiveResult(first.result);
                        setExportFormat(isVideoFile(first.file) ? 'mp4' : 'wav');
                    }
                }
                return next;
            });

            for (const item of newItems) {
                void probeMediaDuration(item.file).then((durationSec) => {
                    setQueue((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, durationSec } : entry)));
                });
            }
        },
        [activeIndex],
    );

    const selectItem = useCallback((index: number) => {
        setQueue((prev) => {
            const item = prev[index];
            if (!item) return prev;
            setActiveIndex(index);
            setActiveResult(item.result);
            setExportFormat(isVideoFile(item.file) ? 'mp4' : 'wav');
            return prev;
        });
    }, []);

    const removeItem = useCallback(
        (index: number) => {
            if (isProcessing) return;
            setQueue((prev) => {
                const next = prev.filter((_, i) => i !== index);
                if (next.length === 0) {
                    setActiveIndex(-1);
                    setActiveResult(null);
                } else if (activeIndex === index) {
                    setActiveIndex(0);
                    setActiveResult(next[0].result);
                    setExportFormat(isVideoFile(next[0].file) ? 'mp4' : 'wav');
                } else if (activeIndex > index) {
                    setActiveIndex(activeIndex - 1);
                }
                return next;
            });
        },
        [activeIndex, isProcessing],
    );

    const clearQueue = useCallback(() => {
        if (isProcessing) return;
        setQueue([]);
        setActiveIndex(-1);
        setActiveResult(null);
        setProgress(0);
        setStatusText('');
        setElapsedText('');
        setErrorText(null);
    }, [isProcessing]);

    const runWorkerJob = useCallback(
        (
            channels: Float32Array[],
            selectedModel: MusicRemoverModelId,
            selectedBackend: BackendMode,
            onProgress: (pct: number, text: string) => void,
        ): Promise<{ channels: Float32Array[]; sampleRate: number; provider: string }> => {
            return new Promise((resolve, reject) => {
                workerRef.current?.terminate();
                const worker = new Worker(new URL('../lib/music-remover.worker.ts', import.meta.url), {
                    type: 'module',
                });
                workerRef.current = worker;

                worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
                    const msg = event.data;
                    if (msg.type === 'STATUS') {
                        onProgress(15, msg.text);
                    } else if (msg.type === 'PROGRESS') {
                        const pct = Math.max(15, Math.min(95, Math.round(15 + msg.percent * 0.8)));
                        onProgress(pct, msg.text);
                    } else if (msg.type === 'DONE') {
                        resolve({ channels: msg.channels, sampleRate: msg.sampleRate, provider: msg.provider });
                    } else if (msg.type === 'ERROR') {
                        reject(new Error(msg.error));
                    }
                };

                worker.onerror = () => reject(new Error('Audio separation worker crashed.'));

                const req: WorkerRequest = {
                    type: 'PROCESS',
                    modelKey: selectedModel,
                    backendMode: selectedBackend,
                    channels,
                    origin: window.location.origin,
                };
                worker.postMessage(req);
            });
        },
        [],
    );

    const processSingleFile = useCallback(
        async (item: QueueItem, trim: TrimRange, isQuickPreview15: boolean): Promise<SeparationResult> => {
            const spec = MODEL_SPECS[modelId];
            const isVid = isVideoFile(item.file);

            const updateItemProgress = (pct: number, text: string) => {
                setProgress(pct);
                setStatusText(text);
                if (startTimeRef.current !== null && pct > 15 && pct < 96) {
                    const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
                    const etaSec = Math.max(0, elapsedSec / (pct / 100) - elapsedSec);
                    setElapsedText(`Elapsed: ${formatElapsed(elapsedSec * 1000)}${formatEta(etaSec)}`);
                }
                setQueue((prev) =>
                    prev.map((entry) =>
                        entry.id === item.id
                            ? { ...entry, status: 'processing', progress: pct, statusText: text }
                            : entry,
                    ),
                );
            };

            await whenCachingReady();

            if (isVid && !(await downloads.isDownloaded('ffmpeg'))) {
                updateItemProgress(3, 'Downloading FFmpeg video engine (one-time)...');
                await downloads.download('ffmpeg');
            }

            updateItemProgress(5, isVid ? 'Extracting audio from video...' : 'Decoding audio...');

            let decoded: { channels: Float32Array[]; durationSec?: number };
            if (!isVid) {
                try {
                    decoded = await decodeAudioViaWebAudio(item.file, spec.sampleRate, spec.channels, trim);
                } catch {
                    if (!(await downloads.isDownloaded('ffmpeg'))) {
                        updateItemProgress(4, 'Downloading FFmpeg audio decoder (one-time)...');
                        await downloads.download('ffmpeg');
                    }
                    decoded = await extractAudioViaFFmpeg(item.file, spec.sampleRate, spec.channels, trim);
                }
            } else {
                decoded = await extractAudioViaFFmpeg(item.file, spec.sampleRate, spec.channels, trim);
            }

            if (!decoded.channels[0] || decoded.channels[0].length === 0) {
                throw new Error('Could not extract audio or selected trim range is empty.');
            }

            const originalChannels = decoded.channels;
            const durationSec = originalChannels[0].length / spec.sampleRate;

            updateItemProgress(15, 'Loading AI vocal isolation model...');
            const separated = await runWorkerJob(originalChannels, modelId, backend, updateItemProgress);

            if (cancelledRef.current) {
                throw new Error('Cancelled by user.');
            }

            updateItemProgress(96, 'Encoding cleaned speech WAV...');
            const cleanAudioWavBlob = new Blob([encodeWav(separated.channels, separated.sampleRate)], {
                type: 'audio/wav',
            });
            const originalAudioWavBlob = new Blob([encodeWav(originalChannels, spec.sampleRate)], {
                type: 'audio/wav',
            });

            let cleanVideoBlob: Blob | null = null;
            if (isVid) {
                updateItemProgress(98, 'Muxing cleaned audio back into MP4...');
                cleanVideoBlob = await remuxVideoWithAudio(item.file, separated.channels, separated.sampleRate, trim);
            }

            void refreshCachedModels();

            return {
                file: item.file,
                isVideo: isVid,
                sampleRate: separated.sampleRate,
                durationSec,
                provider: separated.provider,
                modelId,
                isQuickPreview15,
                trim,
                originalChannels,
                cleanChannels: separated.channels,
                cleanAudioWavBlob,
                originalAudioWavBlob,
                cleanVideoBlob,
            };
        },
        [backend, modelId, refreshCachedModels, runWorkerJob],
    );

    const startProcessing = useCallback(
        async (quickPreview15 = false) => {
            if (isProcessing || queue.length === 0) return;

            let trim: TrimRange = { startSec: 0, endSec: null };
            if (quickPreview15) {
                const dur = activeItem?.durationSec ?? null;
                trim = { startSec: 0, endSec: dur !== null && dur < 15 ? dur : 15 };
            } else {
                if (!trimValidation.valid) {
                    toast.error(trimValidation.error);
                    return;
                }
                trim = trimValidation.trim;
            }

            cancelledRef.current = false;
            setIsProcessing(true);
            setErrorText(null);
            startTimer();

            const targets = quickPreview15
                ? [activeItem ?? queue[0]].filter(Boolean)
                : queue.length === 1
                  ? [queue[0]]
                  : queue;

            try {
                for (let i = 0; i < targets.length; i++) {
                    if (cancelledRef.current) break;
                    const item = targets[i];
                    const queueIdx = queue.findIndex((q) => q.id === item.id);
                    if (queueIdx >= 0) setActiveIndex(queueIdx);

                    try {
                        const result = await processSingleFile(item, trim, quickPreview15);
                        setQueue((prev) =>
                            prev.map((entry) =>
                                entry.id === item.id
                                    ? { ...entry, status: 'done', progress: 100, statusText: 'Done', result }
                                    : entry,
                            ),
                        );
                        setActiveResult(result);
                        setExportFormat(result.isVideo ? 'mp4' : 'wav');
                    } catch (err) {
                        const message = err instanceof Error ? err.message : 'Processing failed.';
                        if (cancelledRef.current) break;
                        setQueue((prev) =>
                            prev.map((entry) =>
                                entry.id === item.id
                                    ? { ...entry, status: 'error', statusText: 'Failed', error: message }
                                    : entry,
                            ),
                        );
                        setErrorText(message);
                        toast.error(message);
                    }
                }
                if (!cancelledRef.current) {
                    setProgress(100);
                    setStatusText(quickPreview15 ? '15s preview ready!' : 'Music removal complete!');
                }
            } finally {
                stopTimer();
                setIsProcessing(false);
            }
        },
        [activeItem, isProcessing, processSingleFile, queue, startTimer, stopTimer, trimValidation],
    );

    const cancelProcessing = useCallback(() => {
        cancelledRef.current = true;
        workerRef.current?.postMessage({ type: 'CANCEL' });
        workerRef.current?.terminate();
        workerRef.current = null;
        stopTimer();
        setIsProcessing(false);
        setProgress(0);
        setStatusText('Cancelled by user.');
    }, [stopTimer]);

    const downloadResult = useCallback(
        async (result: SeparationResult, format: ExportFormat) => {
            const baseName = result.file.name.replace(/\.[^/.]+$/, '');
            const prefix = result.isQuickPreview15 ? 'preview_no_music_' : 'no_music_';
            setIsExporting(true);
            try {
                if (format === 'mp4' && result.isVideo) {
                    if (strength === 100 && result.cleanVideoBlob) {
                        triggerDownload(result.cleanVideoBlob, `${prefix}${baseName}.mp4`);
                    } else {
                        const mixed = mixChannels(result.originalChannels, result.cleanChannels, strength);
                        const remuxed = await remuxVideoWithAudio(result.file, mixed, result.sampleRate, result.trim);
                        triggerDownload(remuxed, `${prefix}${baseName}.mp4`);
                    }
                } else {
                    if (strength === 100) {
                        triggerDownload(result.cleanAudioWavBlob, `${prefix}${baseName}.wav`);
                    } else {
                        const mixed = mixChannels(result.originalChannels, result.cleanChannels, strength);
                        const wavBlob = new Blob([encodeWav(mixed, result.sampleRate)], { type: 'audio/wav' });
                        triggerDownload(wavBlob, `${prefix}${baseName}.wav`);
                    }
                }
            } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Export failed.');
            } finally {
                setIsExporting(false);
            }
        },
        [strength],
    );

    const downloadAllDone = useCallback(async () => {
        const done = queue.filter(
            (item): item is QueueItem & { result: SeparationResult } => item.status === 'done' && item.result !== null,
        );
        for (const item of done) {
            await downloadResult(item.result, item.result.isVideo ? exportFormat : 'wav');
        }
    }, [downloadResult, exportFormat, queue]);

    return {
        queue,
        activeIndex,
        activeItem,
        activeResult,
        modelId,
        setModelId,
        backend,
        setBackend,
        cachedModels,
        trimStart,
        setTrimStart,
        trimEnd,
        setTrimEnd,
        trimValidation,
        isProcessing,
        progress,
        statusText,
        elapsedText,
        errorText,
        abMode,
        setAbMode,
        strength,
        setStrength,
        exportFormat,
        setExportFormat,
        isExporting,
        addFiles,
        selectItem,
        removeItem,
        clearQueue,
        startProcessing,
        cancelProcessing,
        downloadResult,
        downloadAllDone,
    };
}
