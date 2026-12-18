'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { decodeFile } from '@/features/audio-editor/lib/decode';
import type { Pcm } from '@/features/audio-editor/lib/pcm';
import { renderCuts } from '@/features/jump-cut/lib/render';
import { probe } from '@/features/video-editor/lib/media';
import type { SourceInfo } from '@/features/video-editor/types';
import { measureMotion } from '../lib/motion';
import { complement, defaultTarget, MIN_VIDEO_SECONDS, pickSegments, scoreWindows } from '../lib/select';
import { loudnessPerWindow, sampleStep, windowSignals } from '../lib/signals';

export interface Source {
    file: File;
    url: string;
    info: SourceInfo;
    pcm: Pcm;
    /** One liveliness score per half second. */
    scores: number[];
}

export interface Activity {
    label: string;
    progress: number;
}

export interface Result {
    blob: Blob;
    url: string;
}

/** The video has no sound track, so the result gets a silent one. */
const SILENT_RATE = 8000;
const silentSound = (duration: number): Pcm => ({
    sampleRate: SILENT_RATE,
    channels: [new Float32Array(Math.ceil(duration * SILENT_RATE))],
});

/** Reads the sound and the motion of a video and scores each half second. */
async function analyse(
    file: File,
    url: string,
    info: SourceInfo,
    signal: AbortSignal,
    report: (activity: Activity) => void,
): Promise<Pick<Source, 'pcm' | 'scores'>> {
    const share = info.hasAudio ? 0.25 : 0;
    const pcm = info.hasAudio
        ? await decodeFile(file, null, {
              signal,
              onProgress: (progress) => report({ label: 'Listening to the video', progress: progress * share }),
          })
        : silentSound(info.duration);
    signal.throwIfAborted();
    const step = sampleStep(info.duration);
    const differences = await measureMotion(
        url,
        info.duration,
        step,
        (done) => report({ label: 'Measuring the motion', progress: share + done * (1 - share) }),
        signal,
    );
    const { motion, change } = windowSignals(differences, step, info.duration);
    const loudness = loudnessPerWindow(pcm.channels, pcm.sampleRate, info.duration);
    return { pcm, scores: scoreWindows({ motion, change, loudness }) };
}

export function useAutoTrim() {
    const [source, setSource] = useState<Source | null>(null);
    const [target, setTarget] = useState(0);
    const [skipped, setSkipped] = useState<ReadonlySet<number>>(new Set());
    const [activity, setActivity] = useState<Activity | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const job = useRef<AbortController | null>(null);

    const cancel = () => job.current?.abort();
    useEffect(() => () => job.current?.abort(), []);
    useEffect(() => () => (source ? URL.revokeObjectURL(source.url) : undefined), [source]);
    useEffect(() => () => (result ? URL.revokeObjectURL(result.url) : undefined), [result]);

    const segments = useMemo(
        () => (source ? pickSegments(source.scores, target, source.info.duration) : []),
        [source, target],
    );
    const active = useMemo(() => segments.filter((_, index) => !skipped.has(index)), [segments, skipped]);

    const run = async (label: string, work: (signal: AbortSignal) => Promise<void>) => {
        cancel();
        const controller = new AbortController();
        job.current = controller;
        setActivity({ label, progress: 0 });
        setError(null);
        try {
            await work(controller.signal);
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            if (job.current === controller) setActivity(null);
        }
    };

    const open = (file: File) =>
        void run('Reading the video', async (signal) => {
            setSource(null);
            setResult(null);
            setSkipped(new Set());
            const info = await probe(file);
            if (info.duration < MIN_VIDEO_SECONDS)
                throw new Error('This video is too short to trim. Use one over 5 seconds.');
            const url = URL.createObjectURL(file);
            try {
                const analysed = await analyse(file, url, info, signal, setActivity);
                signal.throwIfAborted();
                setTarget(defaultTarget(info.duration));
                setSource({ file, url, info, ...analysed });
            } catch (failure) {
                URL.revokeObjectURL(url);
                throw failure;
            }
        });

    const render = () =>
        source &&
        void run('Saving the short video', async (signal) => {
            setResult(null);
            const blob = await renderCuts(
                source.file,
                source.pcm,
                complement(active, source.info.duration),
                { duration: source.info.duration, frameRate: source.info.frameRate },
                { signal, onProgress: (progress) => setActivity({ label: 'Saving the short video', progress }) },
            );
            setResult({ blob, url: URL.createObjectURL(blob) });
        });

    const changeTarget = (seconds: number) => {
        setTarget(seconds);
        setSkipped(new Set());
        setResult(null);
    };

    const toggle = (index: number) => {
        setSkipped((current) => {
            const next = new Set(current);
            if (!next.delete(index)) next.add(index);
            return next;
        });
        setResult(null);
    };

    return {
        source,
        target,
        segments,
        skipped,
        active,
        activity,
        error,
        result,
        open,
        render,
        cancel,
        changeTarget,
        toggle,
    };
}
