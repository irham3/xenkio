import { useCallback, useMemo, useRef, useState } from 'react';
import type { PresetId } from '@/features/reverb-echo/lib/settings';
import { decodeFile } from '../lib/decode';
import { reduceNoise } from '../lib/denoise';
import { changeSpeed, encodeAudio, normalizeLoudness } from '../lib/engine';
import type { LoudnessTarget } from '../lib/ffmpeg-args';
import { exportName, formatInfo, type ExportFormat } from '../lib/formats';
import {
    canRedo,
    canUndo,
    currentState,
    pushState,
    redo as redoHistory,
    startHistory,
    undo as undoHistory,
    type History,
} from '../lib/history';
import {
    append,
    applyGain,
    byteSize,
    cutOut,
    durationOf,
    fade,
    removeSilence as removeSilenceFrom,
    reverse as reverseIn,
    toMono,
    trimTo,
    type Pcm,
    type SilenceOptions,
} from '../lib/pcm';
import { makePodcast, PODCAST_LUFS } from '../lib/podcast';
import { timeAfterCut, timeAfterTrim, type Region } from '../lib/region';
import { addReverb } from '../lib/reverb';
import { encodeWav } from '../lib/wav';
import { analyse } from './use-analysis';
import { useEngineJob, type BusyState } from './use-engine-job';

export type { BusyState };

/** Memory kept for undo steps; the oldest go first once it is full. */
const HISTORY_BUDGET = 800 * 1024 * 1024;

export interface SourceFile {
    name: string;
    size: number;
}

export interface ExportResult {
    blob: Blob;
    name: string;
}

/** State and actions of the audio editor: the decoded audio with undo history, selection, playhead and slow jobs. */
export function useAudioEditor() {
    const [sources, setSources] = useState<SourceFile[]>([]);
    const [history, setHistory] = useState<History<Pcm> | null>(null);
    const [selection, setSelection] = useState<Region | null>(null);
    const [playhead, setPlayhead] = useState(0);
    const { busy, error, setError, needsEngine, run, cancel } = useEngineJob();
    const [exported, setExported] = useState<Pcm | null>(null);
    const [openedDuration, setOpenedDuration] = useState(0);
    const [openedLoudness, setOpenedLoudness] = useState<number | null>(null);
    /** Bumped on open and close, so a late measurement of an old file is dropped. */
    const openingRef = useRef(0);

    const pcm = history ? currentState(history) : null;
    const duration = pcm ? durationOf(pcm) : 0;

    /**
     * Makes `next` the current audio. The playhead, and the selection when `keepSelection` is set, move with
     * `mapTime`; without it they stay where they were, within the new length.
     */
    const commit = useCallback((next: Pcm, mapTime: ((time: number) => number) | null, keepSelection: boolean) => {
        setHistory((prev) => (prev ? pushState(prev, next, byteSize, HISTORY_BUDGET) : startHistory(next)));
        const end = durationOf(next);
        setPlayhead((time) => Math.min(end, mapTime ? mapTime(time) : time));
        setSelection((region) => {
            if (!region || !keepSelection) return null;
            if (!mapTime) return region.end <= end ? region : null;
            const start = Math.min(end, mapTime(region.start));
            const stop = Math.min(end, mapTime(region.end));
            return stop - start > 0 ? { start, end: stop } : null;
        });
    }, []);

    /** Opens files, or adds them after the current audio when one is open already. */
    const addFiles = useCallback(
        async (files: File[]) => {
            if (files.length === 0) return;
            const base = pcm;
            const result = await run(
                'open',
                files.length > 1 ? 'Reading files' : `Reading ${files[0].name}`,
                async (job) => {
                    let joined = base;
                    for (const file of files) {
                        const decoded = await decodeFile(file, joined?.sampleRate ?? null, job);
                        joined = joined ? append(joined, decoded) : decoded;
                    }
                    return joined;
                },
            );
            if (!result) return;
            setSources((prev) => [...prev, ...files.map((file) => ({ name: file.name, size: file.size }))]);
            const added = durationOf(result) - (base ? durationOf(base) : 0);
            setOpenedDuration((prev) => (base ? prev : 0) + added);
            if (base) commit(result, null, true);
            else {
                setHistory(startHistory(result));
                setPlayhead(0);
                setSelection(null);
                setExported(null);
                setOpenedLoudness(null);
                const opening = ++openingRef.current;
                void analyse(result).then(({ loudness }) => {
                    if (openingRef.current === opening) setOpenedLoudness(loudness);
                });
            }
        },
        [pcm, run, commit],
    );

    const close = useCallback(() => {
        cancel();
        openingRef.current++;
        setOpenedLoudness(null);
        setSources([]);
        setHistory(null);
        setSelection(null);
        setPlayhead(0);
        setError(null);
        setExported(null);
        setOpenedDuration(0);
    }, [cancel, setError]);

    const edits = useMemo(() => {
        /** An edit that keeps the length: playhead and selection stay. */
        const reshape = (fn: (current: Pcm) => Pcm) => {
            if (pcm) commit(fn(pcm), null, true);
        };
        /** An edit that changes the length: the selection is used up. */
        const resize = (fn: (current: Pcm) => Pcm, mapTime: ((time: number) => number) | null) => {
            if (pcm) commit(fn(pcm), mapTime, false);
        };
        return {
            trim: () =>
                selection &&
                resize(
                    (p) => trimTo(p, selection),
                    (t) => timeAfterTrim(t, selection),
                ),
            cut: () =>
                selection &&
                resize(
                    (p) => cutOut(p, selection),
                    (t) => timeAfterCut(t, selection),
                ),
            fadeIn: (seconds: number) => reshape((p) => fade(p, 'in', seconds)),
            fadeOut: (seconds: number) => reshape((p) => fade(p, 'out', seconds)),
            gain: (db: number) => reshape((p) => applyGain(p, db, selection)),
            reverse: () => reshape((p) => reverseIn(p, selection)),
            mono: () => reshape(toMono),
            removeSilence: (options: SilenceOptions) => resize((p) => removeSilenceFrom(p, options), null),
            speed: async (rate: number) => {
                if (!pcm) return;
                const next = await run('edit', `Changing speed to ${rate}×`, (job) => changeSpeed(pcm, rate, job));
                if (next) commit(next, (t) => t / rate, true);
            },
            denoise: async () => {
                if (!pcm) return;
                const next = await run('edit', 'Reducing noise', (job) => reduceNoise(pcm, selection, job));
                if (next) commit(next, null, true);
            },
            podcast: async () => {
                if (!pcm) return;
                const next = await run('edit', `Making it podcast-ready (${PODCAST_LUFS} LUFS)`, (job) =>
                    makePodcast(pcm, job),
                );
                if (next) commit(next, null, true);
            },
            reverb: async (preset: PresetId) => {
                if (!pcm) return;
                const next = await run('edit', 'Adding reverb', (job) => addReverb(pcm, preset, job.signal));
                if (next) commit(next, null, true);
            },
            normalize: async (target: LoudnessTarget) => {
                if (!pcm) return;
                const next = await run('edit', `Normalising to ${target} LUFS`, (job) =>
                    normalizeLoudness(pcm, target, job),
                );
                if (next) commit(next, null, true);
            },
        };
    }, [pcm, selection, commit, run]);

    const undo = useCallback(() => setHistory((prev) => prev && undoHistory(prev)), []);
    const redo = useCallback(() => setHistory((prev) => prev && redoHistory(prev)), []);

    const exportAudio = useCallback(
        async (format: ExportFormat, bitrate: number): Promise<ExportResult | null> => {
            if (!pcm) return null;
            const name = exportName(sources[0]?.name ?? 'audio', format);
            const blob =
                format === 'wav'
                    ? encodeWav(pcm)
                    : await run('export', `Exporting ${formatInfo(format).label}`, (job) =>
                          encodeAudio(pcm, format, bitrate, job),
                      );
            if (!blob) return null;
            setExported(pcm);
            return { blob, name };
        },
        [pcm, sources, run],
    );

    return {
        sources,
        /** Size and length of everything that was opened, and the loudness it was opened at. */
        before: {
            size: sources.reduce((sum, file) => sum + file.size, 0),
            duration: openedDuration,
            loudness: openedLoudness,
        },
        pcm,
        duration,
        selection,
        setSelection,
        playhead,
        setPlayhead,
        busy,
        error,
        setError,
        needsEngine,
        cancel,
        addFiles,
        close,
        edits,
        undo,
        redo,
        canUndo: history ? canUndo(history) : false,
        canRedo: history ? canRedo(history) : false,
        /** Edits made since the file was opened or last exported. */
        unsaved: history !== null && history.index > 0 && exported !== pcm,
        exportAudio,
    };
}
