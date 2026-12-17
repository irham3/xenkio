'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { STEMS } from '@/features/music-remover/constants';
import { decodeMedia, isVideoFile, probeMediaDuration } from '@/features/music-remover/lib/media';
import { createSeparationWorker, runWorkerJob } from '@/features/music-remover/lib/worker-job';
import type { BackendMode } from '@/features/music-remover/types';
import { assertDownloaded } from '@/lib/downloads';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { CLEANER_DOWNLOAD_ID, LAYER_INFO, modelDownloadId, modelOf, SAMPLE_RATE } from '../constants';
import type { EraserModelId, Layer, LayerId, Separation } from '../types';
import { forCleaner, splitSpeech, withoutVocals } from '../lib/layers';

export interface Activity {
    percent: number;
    text: string;
}

const layer = (id: LayerId, channels: Float32Array[]): Layer => ({ id, ...LAYER_INFO[id], channels });

/** Decode takes the first few percent, the split most of the rest, the cleaning what is left. */
const SPLIT_FROM = 4;
const SPLIT_SHARE = 78;
const CLEAN_FROM = SPLIT_FROM + SPLIT_SHARE;
const CLEAN_SHARE = 16;

export function useAudioEraser() {
    const [file, setFile] = useState<File | null>(null);
    const [duration, setDuration] = useState<number | null>(null);
    const [pickedModel, setPickedModel] = useState<EraserModelId | null>(null);
    const [device, setDevice] = useState({ gpu: false, f16: false });
    const [activity, setActivity] = useState<Activity | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [separation, setSeparation] = useState<Separation | null>(null);
    const worker = useRef<Worker | null>(null);
    const job = useRef(0);

    // The cleanest voice split where the graphics card can run it, the light one everywhere else.
    const model: EraserModelId = pickedModel ?? (device.f16 ? 'roformer' : 'umx');
    const modelReady = useDownloaded(modelDownloadId(model));
    const cleanerReady = useDownloaded(CLEANER_DOWNLOAD_ID);

    useEffect(() => {
        void detectDevice().then(({ gpu, f16 }) => setDevice({ gpu, f16 }));
        return () => worker.current?.terminate();
    }, []);

    const cancel = useCallback(() => {
        job.current += 1;
        worker.current?.terminate();
        worker.current = null;
        setActivity(null);
    }, []);

    const load = useCallback(
        (next: File) => {
            cancel();
            setFile(next);
            setSeparation(null);
            setError(null);
            setDuration(null);
            void probeMediaDuration(next).then(setDuration);
        },
        [cancel],
    );

    const split = useCallback(async () => {
        if (!file) return;
        cancel();
        const id = job.current;
        const alive = () => id === job.current;
        const video = isVideoFile(file);
        const backend: BackendMode = device.gpu ? 'webgpu' : 'wasm';
        setError(null);
        setSeparation(null);
        setActivity({ percent: 0, text: 'Reading the sound' });

        try {
            // Nothing is fetched that was not downloaded on purpose first
            await assertDownloaded(modelDownloadId(model));
            await assertDownloaded(CLEANER_DOWNLOAD_ID);
            if (video) await assertDownloaded('ffmpeg');

            const { channels: original } = await decodeMedia(file, SAMPLE_RATE, 2, null);
            if (!alive()) return;
            if (!original[0]?.length) throw new Error('No sound was found in this file.');

            const next = createSeparationWorker();
            worker.current = next;
            const separated = await runWorkerJob(
                next,
                { type: 'PROCESS', modelKey: model, backendMode: backend, channels: original },
                (percent, text) => {
                    if (alive()) setActivity({ percent: SPLIT_FROM + ((percent ?? 0) * SPLIT_SHARE) / 100, text });
                },
            );
            if (!alive()) return;

            const stems = STEMS.map((_, i) => separated.channels.slice(i * 2, i * 2 + 2));
            const vocals = modelOf(model).splitsMusic ? stems[STEMS.indexOf('vocals')] : separated.channels;

            setActivity({ percent: CLEAN_FROM, text: 'Cleaning the voice' });
            const speech = forCleaner(vocals);
            // One frame at a time on the GPU is slower than on the processor, so the cleaner stays on it.
            const cleaned = await runWorkerJob(
                next,
                { type: 'PROCESS', modelKey: 'gtcrn', backendMode: 'wasm', channels: [speech] },
                (percent) => {
                    if (alive())
                        setActivity({
                            percent: CLEAN_FROM + ((percent ?? 0) * CLEAN_SHARE) / 100,
                            text: 'Cleaning the voice',
                        });
                },
            );
            if (!alive()) return;
            next.terminate();
            worker.current = null;

            const { voice, noise } = splitSpeech(vocals, speech, cleaned.channels[0]);
            const music = modelOf(model).splitsMusic
                ? (['drums', 'bass', 'other'] as const).map((stem) => layer(stem, stems[STEMS.indexOf(stem)]))
                : [layer('music', withoutVocals(original, vocals))];
            setSeparation({
                layers: [layer('voice', voice), layer('noise', [noise]), ...music],
                original,
                sampleRate: SAMPLE_RATE,
                provider: separated.provider,
            });
            setActivity(null);
        } catch (cause) {
            if (!alive()) return;
            cancel();
            setError(cause instanceof Error ? cause.message : 'The file could not be split.');
        }
    }, [cancel, device.gpu, file, model]);

    return {
        file,
        duration,
        isVideo: file ? isVideoFile(file) : false,
        model,
        setModel: setPickedModel,
        device,
        ready: modelReady && cleanerReady,
        activity,
        error,
        separation,
        load,
        split,
        cancel,
    };
}
