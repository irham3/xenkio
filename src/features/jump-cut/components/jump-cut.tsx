'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { JumpCutScene } from './jump-cut-scene';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { decodeFile } from '@/features/audio-editor/lib/decode';
import type { Pcm } from '@/features/audio-editor/lib/pcm';
import { probe } from '@/features/video-editor/lib/media';
import type { SourceInfo } from '@/features/video-editor/types';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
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

    const dropzone = useDropzone({
        onDrop: ([file]) => file && open(file),
        accept: { 'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.m4v'] },
        multiple: false,
        disabled: busy !== null,
    });

    const problem = error && (
        <p role="alert" className="font-medium text-error-600">
            {error}
        </p>
    );

    if (!source) {
        return (
            <div className="space-y-5">
                {problem}
                <StartSheet
                    dropzone={dropzone}
                    title={busy === 'reading' ? 'Listening to the video' : 'Drop a video here'}
                    hint="A video with someone talking: MP4, MOV, WebM, MKV or M4V. It stays on this device"
                    action="Choose a video"
                    onFiles={([file]) => file && open(file)}
                    disabled={busy !== null}
                    scene={<JumpCutScene />}
                />
                <DownloadRows ids={['ffmpeg']} />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {problem}
            <DownloadRows ids={['ffmpeg']} />
            <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="min-w-0 space-y-4">
                    <video
                        ref={video}
                        src={source.url}
                        controls
                        playsInline
                        onTimeUpdate={jumpCuts}
                        aria-label={source.file.name}
                        className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
                    />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={skip}
                            onChange={(event) => setSkip(event.target.checked)}
                            className="size-[1.125rem] accent-primary"
                        />
                        Skip the cuts while playing
                    </label>
                    <Waveform
                        channels={source.pcm.channels}
                        duration={source.info.duration}
                        cuts={cuts}
                        kept={kept}
                        onToggle={toggle}
                    />
                    <p role="status" className="text-ink">
                        {active.length === 0
                            ? 'No cuts with these settings.'
                            : `${active.length} ${active.length === 1 ? 'cut' : 'cuts'}: ${formatClock(source.info.duration)} becomes ${formatClock(source.info.duration - removed)}. Striped parts go; press one to keep it.`}
                    </p>
                    <div className="space-y-2">
                        <p className="text-[0.9375rem] break-all text-gray-600">{source.file.name}</p>
                        <AddFiles dropzone={dropzone} label="Choose another video" disabled={busy !== null} />
                    </div>
                </div>

                <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold text-ink">What counts as a pause</h2>
                        {SLIDERS.map(({ key, label, min, max, step, unit }) => (
                            <label key={key} className="block space-y-1">
                                <span className="flex justify-between gap-2 text-ink">
                                    {label}
                                    <span className="text-gray-600 tabular-nums">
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
                                    className="h-11 w-full accent-primary"
                                />
                            </label>
                        ))}
                    </section>

                    <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                        {busy === 'rendering' ? (
                            <>
                                <p role="status" className="text-ink tabular-nums">
                                    Rendering {Math.round(progress * 100)}%
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        stop();
                                        setBusy(null);
                                    }}
                                    className="btn-secondary w-full"
                                >
                                    Stop
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={render}
                                disabled={!ready || active.length === 0 || busy !== null}
                                className={result ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                            >
                                Cut the video
                            </button>
                        )}
                        {!ready && (
                            <p className="text-[0.9375rem] text-gray-600">Download the video engine above first.</p>
                        )}
                        {result && (
                            <>
                                <p className="text-ink">
                                    {formatClock(source.info.duration)} became{' '}
                                    {formatClock(source.info.duration - removed)}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => save(result, `${source.file.name.replace(/\.[^.]+$/, '')}-cut.mp4`)}
                                    className="btn-primary min-h-12 w-full"
                                >
                                    <DownloadSimple weight="bold" aria-hidden="true" className="size-4" /> Download MP4
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
