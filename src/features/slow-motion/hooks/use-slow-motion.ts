'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { assertDownloaded } from '@/lib/downloads';
import { detectDevice } from '@/lib/downloads/device';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { whenCachingReady } from '@/lib/service-worker';
import { MIN_SECONDS, MODELS, SPEEDS } from '../constants';
import { maxSeconds, smoothProblem } from '../lib/limits';
import { makeVideo, probeVideo, type Made } from '../lib/video';
import type { Backend, ModelId, SpeedId, VideoInfo } from '../types';

export interface Source {
    file: File;
    info: VideoInfo;
    /** Plays the original in the page. */
    url: string;
}

export interface Result {
    url: string;
    made: Made;
    speed: SpeedId;
    from: number;
    to: number;
}

export interface Activity {
    download?: { loaded: number; total: number };
    /** How far along the range is, 0 to 1. */
    share: number;
    /** Milliseconds since the model was ready, for the time left. */
    elapsed: number;
}

/** The default range: the start of the clip, short enough to try quickly. */
const DEFAULT_SECONDS = 8;

export function useSlowMotion() {
    const [source, setSource] = useState<Source | null>(null);
    const [backend, setBackend] = useState<Backend | null>(null);
    const [speed, setSpeed] = useState<SpeedId>('x2');
    const [model, setModel] = useState<ModelId>('fast');
    const [chosen, setRangeState] = useState<[number, number]>([0, 0]);
    const [activity, setActivity] = useState<Activity | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const modelReady = useDownloaded(MODELS[model].downloadId);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        void detectDevice().then((device) => setBackend(device.gpu ? 'gpu' : 'cpu'));
    }, []);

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
    useEffect(() => () => abortRef.current?.abort(), []);

    const limit = source && backend ? maxSeconds(source.info.fps, backend) : 0;
    // Until the device is known the limit is unknown too; once it is, a range that is too long is cut back.
    const range: [number, number] =
        limit > 0 && chosen[1] - chosen[0] > limit ? [chosen[0], chosen[0] + limit] : chosen;
    const cancel = useCallback(() => abortRef.current?.abort(), []);

    /** Moves one end of the range; the other end follows when the range would pass the limit. */
    const setRange = useCallback(
        (from: number, to: number, moved: 'from' | 'to') => {
            if (!source) return;
            const duration = source.info.duration;
            let start = Math.max(0, Math.min(from, duration));
            let end = Math.max(0, Math.min(to, duration));
            if (limit > 0 && end - start > limit) {
                if (moved === 'from') end = start + limit;
                else start = end - limit;
            }
            if (end - start < MIN_SECONDS) {
                if (moved === 'from') start = Math.max(0, end - MIN_SECONDS);
                else end = Math.min(duration, start + MIN_SECONDS);
            }
            setRangeState([start, end]);
            setResult(null);
        },
        [source, limit],
    );

    const load = useCallback(
        async (file: File) => {
            cancel();
            setError('');
            try {
                const info = await probeVideo(file);
                const end = Math.min(info.duration, DEFAULT_SECONDS);
                setSource({ file, info, url: URL.createObjectURL(file) });
                setRangeState([0, end]);
                setResult(null);
                setSaved(false);
            } catch (problem) {
                setError(problem instanceof Error ? problem.message : 'This video could not be opened.');
            }
        },
        [cancel],
    );

    const problem = source ? smoothProblem(source.info.fps, SPEEDS[speed].plan) : null;

    const start = async () => {
        if (!source || !backend || activity || problem) return;
        const controller = new AbortController();
        abortRef.current = controller;
        const [from, to] = range;
        const began = { at: 0 };
        setError('');
        setActivity({ share: 0, elapsed: 0 });
        try {
            await assertDownloaded(MODELS[model].downloadId);
            await whenCachingReady();
            const made = await makeVideo({
                file: source.file,
                info: source.info,
                plan: SPEEDS[speed].plan,
                model,
                backend,
                from,
                to,
                signal: controller.signal,
                onDownload: (loaded, total) => setActivity((a) => a && { ...a, download: { loaded, total } }),
                onProgress: (share) => {
                    began.at ||= performance.now();
                    setActivity({ share, elapsed: performance.now() - began.at });
                },
            });
            setResult({ url: URL.createObjectURL(made.blob), made, speed, from, to });
            setSaved(false);
        } catch (failure) {
            if (!controller.signal.aborted) {
                setError(failure instanceof Error ? failure.message : 'Making the video failed. Try again.');
            }
        } finally {
            abortRef.current = null;
            setActivity(null);
        }
    };

    return {
        source,
        load,
        backend,
        limit,
        speed,
        setSpeed: (next: SpeedId) => {
            setSpeed(next);
            setResult(null);
        },
        model,
        setModel: (next: ModelId) => {
            setModel(next);
            setResult(null);
        },
        modelReady,
        range,
        setRange,
        problem,
        activity,
        start,
        cancel,
        result,
        error,
        unsaved: Boolean(result) && !saved,
        markSaved: () => setSaved(true),
    };
}
