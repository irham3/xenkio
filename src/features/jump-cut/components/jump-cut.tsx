'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DownloadSimple, FilmStrip } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { decodeFile } from '@/features/audio-editor/lib/decode';
import type { Pcm } from '@/features/audio-editor/lib/pcm';
import { probe } from '@/features/video-editor/lib/media';
import type { SourceInfo } from '@/features/video-editor/types';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { formatClock } from '../lib/clock';
import { DEFAULT_SETTINGS, findSilences, type SilenceSettings } from '../lib/cuts';
import { renderCuts } from '../lib/render';
import { Waveform } from './waveform';

const SLIDERS: { key: keyof SilenceSettings; label: string; min: number; max: number; step: number; unit: string }[] = [
    { key: 'thresholdDb', label: 'Silence threshold', min: -60, max: -15, step: 1, unit: 'dB' },
    { key: 'minSilence', label: 'Shortest pause to cut', min: 0.2, max: 3, step: 0.1, unit: 's' },
    { key: 'margin', label: 'Margin around speech', min: 0, max: 0.5, step: 0.05, unit: 's' },
];

interface Source {
    file: File;
    url: string;
    info: SourceInfo;
    pcm: Pcm;
}

export function JumpCut() {
    const ready = useDownloaded('ffmpeg');
    const [source, setSource] = useState<Source | null>(null);
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [kept, setKept] = useState<ReadonlySet<number>>(new Set());
    const [busy, setBusy] = useState<'reading' | 'rendering' | null>(null);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<Blob | null>(null);
    const [skip, setSkip] = useState(true);
    const video = useRef<HTMLVideoElement>(null);
    const job = useRef<AbortController | null>(null);

    const stop = () => job.current?.abort();
    useLeaveGuard(busy === 'rendering', stop);
    useEffect(() => () => job.current?.abort(), []);
    useEffect(() => () => (source ? URL.revokeObjectURL(source.url) : undefined), [source]);

    const cuts = useMemo(
        () => (source ? findSilences(source.pcm.channels, source.pcm.sampleRate, settings) : []),
        [source, settings],
    );
    const active = useMemo(() => cuts.filter((_, index) => !kept.has(index)), [cuts, kept]);
    const removed = active.reduce((sum, cut) => sum + cut.end - cut.start, 0);

    const run = async (kind: 'reading' | 'rendering', work: (signal: AbortSignal) => Promise<void>) => {
        stop();
        const controller = new AbortController();
        job.current = controller;
        setBusy(kind);
        setProgress(0);
        setError(null);
        try {
            await work(controller.signal);
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : String(failure));
        } finally {
            if (job.current === controller) setBusy(null);
        }
    };

    const open = (file: File) =>
        void run('reading', async (signal) => {
            setSource(null);
            setResult(null);
            setKept(new Set());
            const info = await probe(file);
            if (!info.hasAudio) throw new Error('This video has no sound, so there is no silence to find.');
            const pcm = await decodeFile(file, null, { signal, onProgress: () => undefined });
            signal.throwIfAborted();
            setSource({ file, url: URL.createObjectURL(file), info, pcm });
        });

    const render = () =>
        source &&
        void run('rendering', async (signal) => {
            setResult(null);
            const blob = await renderCuts(source.file, source.pcm, active, source.info, {
                signal,
                onProgress: setProgress,
            });
            setResult(blob);
        });

    const change = (key: keyof SilenceSettings, value: number) => {
        setSettings((current) => ({ ...current, [key]: value }));
        setKept(new Set());
        setResult(null);
    };

    const toggle = (index: number) => {
        setKept((current) => {
            const next = new Set(current);
            if (!next.delete(index)) next.add(index);
            return next;
        });
        setResult(null);
        if (video.current) video.current.currentTime = Math.max(0, cuts[index].start - 1);
    };

    const jumpCuts = () => {
        const player = video.current;
        if (!player || !skip || player.paused) return;
        const inside = active.find((cut) => player.currentTime >= cut.start && player.currentTime < cut.end - 0.05);
        if (inside) player.currentTime = inside.end;
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: ([file]) => file && open(file),
        accept: { 'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.m4v'] },
        multiple: false,
        disabled: busy !== null,
    });

    return (
        <div className="w-full space-y-4">
            <DownloadRows ids={['ffmpeg']} />

            {error && (
                <p
                    role="alert"
                    className="rounded-2xl border border-error-500/40 bg-error-50 p-4 text-sm text-error-600"
                >
                    {error}
                </p>
            )}

            <div
                {...getRootProps({ role: 'button', 'aria-label': 'Choose or drop a video' })}
                className={cn(
                    'dropzone cursor-pointer px-6 text-center',
                    source ? 'py-4' : 'py-12',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} />
                {!source && <FilmStrip className="mx-auto mb-4 size-10 text-brand" weight="bold" />}
                <p className="font-semibold text-ink">
                    {busy === 'reading'
                        ? 'Listening to the video…'
                        : source
                          ? `${source.file.name} · open another`
                          : 'Drop a video or click to choose'}
                </p>
            </div>
            {!source && <DriveLinkImport onFile={open} disabled={busy !== null} />}

            {source && (
                <div className="space-y-5 rounded-2xl border border-gray-200 bg-surface p-4 sm:p-6">
                    <video
                        ref={video}
                        src={source.url}
                        controls
                        playsInline
                        onTimeUpdate={jumpCuts}
                        className="mx-auto max-h-[22rem] w-full rounded-xl bg-black"
                    />
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        <input type="checkbox" checked={skip} onChange={(event) => setSkip(event.target.checked)} />
                        Skip the cuts while playing
                    </label>

                    <Waveform
                        channels={source.pcm.channels}
                        duration={source.info.duration}
                        cuts={cuts}
                        kept={kept}
                        onToggle={toggle}
                    />
                    <p role="status" className="text-sm text-gray-600">
                        {active.length === 0
                            ? 'No cuts with these settings.'
                            : `${active.length} ${active.length === 1 ? 'cut' : 'cuts'}: ${formatClock(source.info.duration)} becomes ${formatClock(source.info.duration - removed)}.`}
                    </p>

                    <div className="grid gap-4 sm:grid-cols-3">
                        {SLIDERS.map(({ key, label, min, max, step, unit }) => (
                            <label key={key} className="space-y-1 text-sm text-gray-600">
                                <span className="flex justify-between gap-2">
                                    {label}
                                    <span className="tabular-nums text-ink">
                                        {settings[key]} {unit}
                                    </span>
                                </span>
                                <input
                                    type="range"
                                    min={min}
                                    max={max}
                                    step={step}
                                    value={settings[key]}
                                    disabled={busy !== null}
                                    onChange={(event) => change(key, Number(event.target.value))}
                                    className="w-full accent-primary"
                                />
                            </label>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {busy === 'rendering' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        stop();
                                        setBusy(null);
                                    }}
                                    className="btn-secondary"
                                >
                                    Stop
                                </button>
                                <p role="status" className="text-sm tabular-nums text-gray-600">
                                    Rendering {Math.round(progress * 100)}%
                                </p>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={render}
                                disabled={!ready || active.length === 0 || busy !== null}
                                className="btn-primary"
                            >
                                Cut the video
                            </button>
                        )}
                        {result && (
                            <button
                                type="button"
                                onClick={() => save(result, `${source.file.name.replace(/\.[^.]+$/, '')}-cut.mp4`)}
                                className="btn-secondary"
                            >
                                <DownloadSimple weight="bold" /> Download MP4
                            </button>
                        )}
                        {!ready && <p className="text-sm text-gray-600">Download the video engine above first.</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
