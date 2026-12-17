'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { DownloadSimple, FilmStrip, Play, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { save } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { LIMITS, MIN_SECONDS, MODELS, SPEEDS } from '../constants';
import { useSlowMotion, type Activity, type Result, type Source } from '../hooks/use-slow-motion';
import { formatRemaining, remainingMs } from '../lib/estimate';
import { workSize } from '../lib/limits';
import { outputCounts } from '../lib/schedule';
import type { ModelId, SpeedId } from '../types';

const MB = 1024 * 1024;
const megabytes = (bytes: number) => `${Math.round(bytes / MB)} MB`;
const seconds = (value: number) => `${value.toFixed(1)} s`;
const isVideo = (file: File) => file.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(file.name);

const CARD =
    'block cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-primary-600/50 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2';

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, share, elapsed } = activity;
    const loading = download && download.loaded < download.total;
    const left = remainingMs(share, elapsed);
    const percent = loading ? (download.loaded / download.total) * 100 : share * 100;
    return (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-surface p-4" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-sm text-ink">
                    {loading ? (
                        <>
                            Loading the model{' '}
                            <span className="font-mono text-xs text-gray-600">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : share === 0 ? (
                        'Starting the model'
                    ) : (
                        <>
                            Drawing the new frames{' '}
                            <span className="font-mono text-xs text-gray-600">
                                {Math.round(share * 100)}%
                                {left === null
                                    ? ', time left shows after a few seconds'
                                    : `, ${formatRemaining(left)} left`}
                            </span>
                        </>
                    )}
                </p>
                <Button size="sm" variant="outline" className="h-11" onClick={onCancel}>
                    Cancel
                </Button>
            </div>
            <Progress
                value={percent}
                className="h-2"
                role="progressbar"
                aria-label="Progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}
            />
        </div>
    );
}

function RangeSlider({
    label,
    value,
    min,
    max,
    disabled,
    onChange,
}: {
    label: string;
    value: number;
    min: number;
    max: number;
    disabled: boolean;
    onChange: (value: number) => void;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <div className="flex items-baseline justify-between">
                <span id={id} className="text-sm text-ink">
                    {label}
                </span>
                <span className="font-mono text-xs text-gray-600 tabular-nums">{seconds(value)}</span>
            </div>
            <Slider
                aria-labelledby={id}
                className="py-3"
                min={min}
                max={max}
                step={0.1}
                disabled={disabled}
                value={[value]}
                onValueChange={([next]) => onChange(next)}
            />
        </div>
    );
}

/** The original and the result side by side, played together. */
function Compare({ source, result }: { source: Source; result: Result }) {
    const before = useRef<HTMLVideoElement>(null);
    const after = useRef<HTMLVideoElement>(null);
    const { from, to, made, speed } = result;
    const plan = SPEEDS[speed].plan;
    const original = to - from;

    const playBoth = () => {
        if (before.current) {
            before.current.currentTime = from;
            void before.current.play();
        }
        if (after.current) {
            after.current.currentTime = 0;
            void after.current.play();
        }
    };

    return (
        <div className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-2">
                <figure className="space-y-2">
                    <video
                        ref={before}
                        src={source.url}
                        muted
                        playsInline
                        controls
                        preload="metadata"
                        className="w-full rounded-lg bg-black"
                        onLoadedMetadata={(event) => (event.currentTarget.currentTime = from)}
                        // The original loops over the chosen range only.
                        onTimeUpdate={(event) => {
                            if (event.currentTarget.currentTime >= to) {
                                event.currentTarget.currentTime = from;
                                void event.currentTarget.play();
                            }
                        }}
                    />
                    <figcaption className="text-sm text-gray-600">
                        Original, <span className="tabular-nums">{seconds(original)}</span>
                    </figcaption>
                </figure>
                <figure className="space-y-2">
                    <video
                        ref={after}
                        src={result.url}
                        muted={!made.keptSound}
                        playsInline
                        controls
                        loop
                        preload="metadata"
                        className="w-full rounded-lg bg-black"
                    />
                    <figcaption className="text-sm text-gray-600">
                        {plan.kind === 'slow' ? 'Slow motion' : 'Smooth 60 fps'},{' '}
                        <span className="tabular-nums">{seconds(made.seconds)}</span>
                    </figcaption>
                </figure>
            </div>
            <Button variant="outline" className="h-11" onClick={playBoth}>
                <Play weight="fill" aria-hidden />
                Play both from the start
            </Button>
        </div>
    );
}

export function SlowMotion() {
    const tool = useSlowMotion();
    const { source, activity, result, speed, model, backend, range } = tool;
    const busy = Boolean(activity);
    const preview = useRef<HTMLVideoElement>(null);
    const [saving, setSaving] = useState(false);

    useLeaveGuard(busy, tool.cancel);
    useWakeLock(busy);
    useLeaveGuard(tool.unsaved && !busy, undefined, {
        title: 'Leave without downloading?',
        description: 'The new video has not been downloaded yet and will be lost.',
        leave: 'Leave',
        stay: 'Stay',
    });

    const { load, unsaved } = tool;
    const addFiles = useCallback(
        (files: File[]) => {
            const file = files.find(isVideo);
            if (!file) {
                toast.error('Choose a video: MP4, MOV, WebM or MKV.');
                return;
            }
            if (unsaved && !window.confirm('Replace the video? The new one has not been downloaded.')) return;
            void load(file);
        },
        [load, unsaved],
    );
    const dragging = useWindowDrop(addFiles, true);
    const { getRootProps, getInputProps } = useDropzone({
        onDrop: (files, rejected) => addFiles([...files, ...rejected.map(({ file }) => file)]),
        noDrag: true,
        multiple: false,
        accept: { 'video/*': [] },
    });

    const seek = (time: number) => {
        if (preview.current) preview.current.currentTime = time;
    };

    const plan = SPEEDS[speed].plan;
    const [from, to] = range;
    const info = source?.info;
    const limits = backend ? LIMITS[backend] : null;
    const size = info && backend ? workSize(info.width, info.height, backend) : null;
    const counts = info ? outputCounts(Math.round((to - from) * info.fps), to - from, plan) : null;

    const download = () => {
        if (!result || !source) return;
        setSaving(true);
        const base = source.file.name.replace(/\.[^/.]+$/, '') || 'video';
        const label = result.speed === 'smooth' ? 'smooth-60fps' : `slow-${plan.kind === 'slow' ? plan.factor : 1}x`;
        try {
            save(result.made.blob, `${base}-${label}.mp4`);
            tool.markSaved();
        } catch {
            toast.error('The file could not be saved.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="w-full space-y-6">
            <section className="space-y-4" aria-label="Video">
                {source && <StepHeading step={1}>Video</StepHeading>}
                <div
                    {...getRootProps({ 'aria-label': 'Choose a video' })}
                    className={cn(
                        'dropzone flex cursor-pointer flex-col items-center justify-center gap-2 text-center',
                        source ? 'p-4' : 'px-6 py-14 sm:py-20',
                        dragging && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    {!source && <UploadSimple className="size-8 text-brand" weight="bold" aria-hidden />}
                    <p className="text-base font-medium text-ink">
                        {dragging
                            ? 'Drop to open the video'
                            : source
                              ? 'Choose another video'
                              : 'Drop a video anywhere on this page, or click to choose'}
                    </p>
                    {!source && (
                        <p className="text-sm text-gray-600">
                            MP4, MOV, WebM or MKV. A short clip works best; it stays on this device
                        </p>
                    )}
                </div>
                <DriveLinkImport onFile={(file) => addFiles([file])} />
                {tool.error && !source && (
                    <p role="alert" className="text-sm text-red-700">
                        {tool.error}
                    </p>
                )}
                {source && info && (
                    <div className="space-y-2">
                        <video
                            ref={preview}
                            src={source.url}
                            controls
                            muted
                            playsInline
                            preload="metadata"
                            className="mx-auto max-h-[50vh] w-full rounded-lg bg-black"
                        />
                        <p className="font-mono text-xs text-gray-600 tabular-nums">
                            {source.file.name} · {info.width} × {info.height} · {Math.round(info.fps * 10) / 10} fps ·{' '}
                            {seconds(info.duration)} · {formatSize(source.file.size)}
                        </p>
                    </div>
                )}
            </section>

            {source && info && limits && size && counts && backend && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Choose the speed and the part</StepHeading>
                    <fieldset className="space-y-1.5" disabled={busy}>
                        <legend className="text-sm font-medium text-ink">Speed</legend>
                        <div className="grid gap-2 sm:grid-cols-3">
                            {(Object.keys(SPEEDS) as SpeedId[]).map((id) => (
                                <label key={id} className={CARD}>
                                    <input
                                        type="radio"
                                        name="slow-motion-speed"
                                        className="sr-only"
                                        checked={speed === id}
                                        onChange={() => tool.setSpeed(id)}
                                    />
                                    <span className="block text-sm font-medium text-ink">{SPEEDS[id].label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{SPEEDS[id].hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {tool.problem && (
                        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                            {tool.problem}
                        </p>
                    )}

                    <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                        <RangeSlider
                            label="Start"
                            value={from}
                            min={0}
                            max={Math.max(MIN_SECONDS, info.duration)}
                            disabled={busy}
                            onChange={(value) => {
                                tool.setRange(value, to, 'from');
                                seek(value);
                            }}
                        />
                        <RangeSlider
                            label="End"
                            value={to}
                            min={0}
                            max={Math.max(MIN_SECONDS, info.duration)}
                            disabled={busy}
                            onChange={(value) => {
                                tool.setRange(from, value, 'to');
                                seek(value);
                            }}
                        />
                    </div>
                    <p className="text-sm text-gray-600">
                        Up to {seconds(tool.limit)} at {Math.round(info.fps)} fps, and frames up to {limits.longSide}{' '}
                        pixels across. {limits.reason}
                    </p>

                    <fieldset className="space-y-1.5" disabled={busy}>
                        <legend className="text-sm font-medium text-ink">Model</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {(Object.keys(MODELS) as ModelId[]).map((id) => (
                                <label key={id} className={CARD}>
                                    <input
                                        type="radio"
                                        name="slow-motion-model"
                                        className="sr-only"
                                        checked={model === id}
                                        onChange={() => tool.setModel(id)}
                                    />
                                    <span className="block text-sm font-medium text-ink">{MODELS[id].label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{MODELS[id].hint}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <DownloadRows
                        ids={[MODELS[model].downloadId]}
                        compact
                        className="border-t border-dashed border-gray-200 pt-4"
                    />

                    <div className="space-y-1 text-sm text-gray-600">
                        <p className="font-mono text-xs tabular-nums">
                            {counts.made} new frames · result {size.width} × {size.height} · {seconds(counts.seconds)}
                            {plan.kind === 'slow' || !info.hasAudio
                                ? ', no sound'
                                : ', sound kept where the format allows'}
                        </p>
                        {size.scaled && (
                            <p>
                                The video is {info.width} × {info.height}. It is made at {size.width} × {size.height}
                                {backend === 'cpu' ? ', the most the processor does in a useful time' : ''}.
                            </p>
                        )}
                        <p>
                            How long it takes depends on your device. The time left shows once a few seconds of the
                            range are done.
                        </p>
                    </div>

                    {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                    {tool.error && (
                        <p role="alert" className="text-sm text-red-700">
                            {tool.error}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            className="h-12 px-8"
                            disabled={busy || !tool.modelReady || Boolean(tool.problem)}
                            onClick={() => void tool.start()}
                        >
                            <FilmStrip weight="bold" aria-hidden />
                            {plan.kind === 'slow' ? 'Make slow motion' : 'Make it smooth'}
                        </Button>
                        {!tool.modelReady && (
                            <p className="text-sm text-gray-600">
                                Download the model above first. It is saved for offline use.
                            </p>
                        )}
                    </div>
                </section>
            )}

            {source && result && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={3}>Compare and download</StepHeading>
                    <Compare source={source} result={result} />
                    <p className="text-sm text-gray-600">
                        The new frames are guesses by the model. Fast motion, thin objects that cross each other and
                        text can smear or wobble, so watch the whole result before you use it.
                        {result.made.cuts > 0 &&
                            ` ${result.made.cuts} scene ${result.made.cuts === 1 ? 'cut was' : 'cuts were'} held instead of blended.`}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button className="h-12 px-8" disabled={busy || saving} onClick={download}>
                            <DownloadSimple weight="bold" aria-hidden />
                            {saving ? 'Saving' : 'Download MP4'}
                        </Button>
                        <span className="font-mono text-xs text-gray-600 tabular-nums">
                            {result.made.width} × {result.made.height} · {result.made.frames} frames ·{' '}
                            {formatSize(result.made.blob.size)}
                            {result.made.keptSound ? ' · with sound' : ' · no sound'}
                        </span>
                    </div>
                </section>
            )}
        </div>
    );
}
