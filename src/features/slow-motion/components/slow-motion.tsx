'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { SlowMotionScene } from './slow-motion-scene';
import { useCallback, useId, useRef, useState } from 'react';
import { DownloadSimple, FilmStrip, Play } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { Choices } from '@/components/tools/spread';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useWindowDrop } from '@/hooks/use-window-drop';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { save } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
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

function ActivityLine({ activity, onCancel }: { activity: Activity; onCancel: () => void }) {
    const { download, share, elapsed } = activity;
    const loading = download && download.loaded < download.total;
    const left = remainingMs(share, elapsed);
    const percent = loading ? (download.loaded / download.total) * 100 : share * 100;
    return (
        <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 flex-1 text-ink">
                    {loading ? (
                        <>
                            Loading the model{' '}
                            <span className="text-gray-600 tabular-nums">
                                {megabytes(download.loaded)} of {megabytes(download.total)}
                            </span>
                        </>
                    ) : share === 0 ? (
                        'Starting the model'
                    ) : (
                        <>
                            Drawing the new frames{' '}
                            <span className="text-gray-600 tabular-nums">
                                {Math.round(share * 100)}%
                                {left === null
                                    ? ', time left shows after a few seconds'
                                    : `, ${formatRemaining(left)} left`}
                            </span>
                        </>
                    )}
                </p>
                <button type="button" className="btn-secondary" onClick={onCancel}>
                    Cancel
                </button>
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
                <span id={id} className="text-ink">
                    {label}
                </span>
                <span className="text-gray-600 tabular-nums">{seconds(value)}</span>
            </div>
            <Slider
                aria-label={label}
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
                        className="theme-fixed w-full bg-black shadow-md"
                        onLoadedMetadata={(event) => (event.currentTarget.currentTime = from)}
                        // The original loops over the chosen range only.
                        onTimeUpdate={(event) => {
                            if (event.currentTarget.currentTime >= to) {
                                event.currentTarget.currentTime = from;
                                void event.currentTarget.play();
                            }
                        }}
                    />
                    <figcaption className="text-gray-600">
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
                        className="theme-fixed w-full bg-black shadow-md"
                    />
                    <figcaption className="text-gray-600">
                        {plan.kind === 'slow' ? 'Slow motion' : 'Smooth 60 fps'},{' '}
                        <span className="tabular-nums">{seconds(made.seconds)}</span>
                    </figcaption>
                </figure>
            </div>
            <button type="button" className="btn-secondary" onClick={playBoth}>
                <Play weight="bold" aria-hidden="true" className="size-4" />
                Play both from the start
            </button>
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
    const dropzone = useDropzone({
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

    const problem = tool.error && (
        <p role="alert" className="font-medium text-error-600">
            {tool.error}
        </p>
    );

    if (!source) {
        return (
            <div className="space-y-5">
                <StartSheet
                    dropzone={dropzone}
                    title={dragging ? 'Let go to add it' : 'Drop a video here'}
                    hint="MP4, MOV, WebM or MKV. A short clip works best, and it stays on this device"
                    action="Choose a video"
                    onFiles={addFiles}
                    sample={{ label: 'Try a short sample video', files: ['video'] }}
                    scene={<SlowMotionScene />}
                />
                {problem}
            </div>
        );
    }

    const ready = info && limits && size && counts && backend;
    const length = info ? Math.max(MIN_SECONDS, info.duration) : MIN_SECONDS;

    return (
        <div className="space-y-6">
            <div className="grid gap-x-10 gap-y-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="tool-stage min-w-0 space-y-4">
                    <video
                        ref={preview}
                        src={source.url}
                        controls
                        muted
                        playsInline
                        preload="metadata"
                        aria-label={source.file.name}
                        className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
                    />
                    {info && (
                        <p className="text-[0.9375rem] break-all text-gray-600 tabular-nums">
                            {source.file.name}, {info.width} × {info.height}, {Math.round(info.fps * 10) / 10} fps,{' '}
                            {seconds(info.duration)}, {formatSize(source.file.size)}
                        </p>
                    )}
                    {ready && (
                        <div className="space-y-1">
                            {/* The whole video as a strip: the yellow part is what gets slowed */}
                            <div aria-hidden="true" className="h-10 bg-washi-deep">
                                <div
                                    className="theme-fixed h-full bg-marker"
                                    style={{
                                        marginLeft: `${(from / length) * 100}%`,
                                        width: `${((to - from) / length) * 100}%`,
                                    }}
                                />
                            </div>
                            <RangeSlider
                                label="Start"
                                value={from}
                                min={0}
                                max={length}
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
                                max={length}
                                disabled={busy}
                                onChange={(value) => {
                                    tool.setRange(from, value, 'to');
                                    seek(value);
                                }}
                            />
                            <p className="text-[0.9375rem] text-gray-600">
                                Up to {seconds(tool.limit)} at {Math.round(info.fps)} fps, and frames up to{' '}
                                {limits.longSide} pixels across. {limits.reason}
                            </p>
                        </div>
                    )}
                    <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
                        <AddFiles dropzone={dropzone} label={dragging ? 'Let go to add it' : 'Choose another video'} />
                        <DriveLinkImport onFile={(file) => addFiles([file])} />
                    </div>
                </div>

                {ready && (
                    <div className="min-w-0 space-y-6 tool-side-ruled">
                        <section>
                            <h2 className="text-xl font-semibold text-ink">Speed</h2>
                            <Choices
                                legend="Speed"
                                name="slow-motion-speed"
                                className="[&>div]:flex-col"
                                value={speed}
                                onChange={tool.setSpeed}
                                options={(Object.keys(SPEEDS) as SpeedId[]).map((id) => ({
                                    value: id,
                                    label: SPEEDS[id].label,
                                    disabled: busy,
                                }))}
                            />
                            <p className="text-[0.9375rem] text-gray-600">{SPEEDS[speed].hint}</p>
                        </section>
                        {tool.problem && (
                            <p role="status" className="theme-fixed bg-marker px-4 py-3 text-ink">
                                {tool.problem}
                            </p>
                        )}

                        <section className="border-t border-dashed border-gray-300 pt-5">
                            <h2 className="text-xl font-semibold text-ink">Model</h2>
                            <Choices
                                legend="Model"
                                name="slow-motion-model"
                                value={model}
                                onChange={tool.setModel}
                                options={(Object.keys(MODELS) as ModelId[]).map((id) => ({
                                    value: id,
                                    label: MODELS[id].label,
                                    disabled: busy,
                                }))}
                            />
                            <p className="text-[0.9375rem] text-gray-600">{MODELS[model].hint}</p>
                            <DownloadRows ids={[MODELS[model].downloadId]} compact />
                        </section>

                        <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
                            <p className="text-ink tabular-nums">
                                {counts.made} new frames, {size.width} × {size.height}, {seconds(counts.seconds)}
                                {plan.kind === 'slow' || !info.hasAudio
                                    ? ', no sound'
                                    : ', sound kept where the format allows'}
                            </p>
                            <div className="space-y-1 text-[0.9375rem] text-gray-600">
                                {size.scaled && (
                                    <p>
                                        The video is {info.width} × {info.height}. It is made at {size.width} ×{' '}
                                        {size.height}
                                        {backend === 'cpu' ? ', the most the processor does in a useful time' : ''}.
                                    </p>
                                )}
                                <p>
                                    How long it takes depends on your device. The time left shows once a few seconds of
                                    the range are done.
                                </p>
                            </div>
                            {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                            {problem}
                            <div className="tool-action">
                                <button
                                    type="button"
                                    className={result ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                                    disabled={busy || !tool.modelReady || Boolean(tool.problem)}
                                    onClick={() => void tool.start()}
                                >
                                    <FilmStrip weight="bold" aria-hidden="true" className="size-4" />
                                    {plan.kind === 'slow' ? 'Make slow motion' : 'Make it smooth'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {result && (
                <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Before and after</h2>
                    <Compare source={source} result={result} />
                    <p className="text-ink tabular-nums">
                        {result.made.width} × {result.made.height}, {result.made.frames} frames,{' '}
                        {formatSize(result.made.blob.size)}
                        {result.made.keptSound ? ', with sound' : ', no sound'}
                    </p>
                    <p className="text-[0.9375rem] text-gray-600">
                        The new frames are guesses by the model. Fast motion, thin objects that cross each other and
                        text can smear or wobble, so watch the whole result before you use it.
                        {result.made.cuts > 0 &&
                            ` ${result.made.cuts} scene ${result.made.cuts === 1 ? 'cut was' : 'cuts were'} held instead of blended.`}
                    </p>
                    <button
                        type="button"
                        className="btn-primary min-h-12 px-8"
                        disabled={busy || saving}
                        onClick={download}
                    >
                        <DownloadSimple weight="bold" aria-hidden="true" className="size-4" />
                        {saving ? 'Saving' : 'Download MP4'}
                    </button>
                </section>
            )}
        </div>
    );
}
