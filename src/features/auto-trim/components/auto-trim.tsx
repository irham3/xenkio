'use client';

import { useId, useRef } from 'react';
import { DownloadSimple, Scissors, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { formatClock } from '@/features/jump-cut/lib/clock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { cn } from '@/lib/utils';
import { useAutoTrim } from '../hooks/use-auto-trim';
import { MIN_SEGMENT_SECONDS, targetOptions } from '../lib/select';
import { ActivityLine } from './activity-line';
import { Timeline } from './timeline';

const CHOICE =
    'min-h-11 rounded-lg border border-gray-200 px-4 text-sm font-medium text-ink transition-colors hover:border-primary-600/50 aria-pressed:border-primary aria-pressed:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50';

export function AutoTrim() {
    const ready = useDownloaded('ffmpeg');
    const tool = useAutoTrim();
    const { source, target, segments, skipped, active, activity, error, result } = tool;
    const busy = activity !== null;
    const player = useRef<HTMLVideoElement>(null);
    const targetLabel = useId();

    useLeaveGuard(busy, tool.cancel);
    useWakeLock(busy);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: ([file]) => file && tool.open(file),
        accept: { 'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.m4v'] },
        multiple: false,
        disabled: busy,
    });

    const toggle = (index: number) => {
        tool.toggle(index);
        if (player.current) player.current.currentTime = segments[index].start;
    };

    const duration = source?.info.duration ?? 0;
    const kept = active.reduce((sum, segment) => sum + segment.end - segment.start, 0);

    return (
        <div className="w-full space-y-6">
            <DownloadRows ids={['ffmpeg']} />

            {error && (
                <p
                    role="alert"
                    className="rounded-2xl border border-error-500/40 bg-error-50 p-4 text-sm text-error-600"
                >
                    {error}
                </p>
            )}

            <section className="space-y-4" aria-label="Video">
                {source && <StepHeading step={1}>Video</StepHeading>}
                <div
                    {...getRootProps({ role: 'button', 'aria-label': 'Choose or drop a video' })}
                    className={cn(
                        'dropzone cursor-pointer px-6 text-center',
                        source ? 'py-4' : 'py-12',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    {!source && <UploadSimple className="mx-auto mb-4 size-10 text-brand" weight="bold" aria-hidden />}
                    <p className="font-semibold text-ink">
                        {source ? `${source.file.name} · open another` : 'Drop a video or click to choose'}
                    </p>
                    {!source && (
                        <p className="mt-1 text-sm text-gray-600">MP4, MOV, WebM or MKV. It stays on this device</p>
                    )}
                </div>
                {!source && <DriveLinkImport onFile={tool.open} disabled={busy} />}
                {activity && !source && <ActivityLine activity={activity} onCancel={tool.cancel} />}
            </section>

            {source && (
                <section className="panel min-w-0 space-y-5 p-4 sm:p-6">
                    <StepHeading step={2}>Choose how long it should be</StepHeading>
                    <video
                        ref={player}
                        src={source.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="mx-auto max-h-[22rem] w-full rounded-xl bg-black"
                    />

                    <div className="space-y-3">
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Common lengths">
                            {targetOptions(duration).map((option) => (
                                <button
                                    key={option.label}
                                    type="button"
                                    className={CHOICE}
                                    aria-pressed={target === option.seconds}
                                    disabled={busy}
                                    onClick={() => tool.changeTarget(option.seconds)}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-baseline justify-between">
                                <span id={targetLabel} className="text-sm text-ink">
                                    Length of the short video
                                </span>
                                <span className="font-mono text-xs text-gray-600 tabular-nums">{target} s</span>
                            </div>
                            <Slider
                                aria-labelledby={targetLabel}
                                className="py-3"
                                min={MIN_SEGMENT_SECONDS}
                                max={Math.max(MIN_SEGMENT_SECONDS + 1, Math.floor(duration * 0.9))}
                                step={1}
                                disabled={busy}
                                value={[target]}
                                onValueChange={([next]) => tool.changeTarget(next)}
                            />
                        </div>
                    </div>

                    <Timeline
                        scores={source.scores}
                        duration={duration}
                        segments={segments}
                        skipped={skipped}
                        onToggle={toggle}
                    />
                    <p role="status" className="text-sm text-gray-600">
                        {active.length === 0
                            ? 'Nothing is kept. Press a part on the strip to bring it back.'
                            : `${active.length} ${active.length === 1 ? 'part' : 'parts'} kept: ${formatClock(duration)} becomes ${formatClock(kept)}. Press a part on the strip to leave it out.`}
                    </p>
                    <p className="text-sm text-gray-600">
                        The parts are picked for motion and sound, not for what is in them, so a quiet moment that
                        matters can be missed. Check the result.
                    </p>

                    {activity && source && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            className="h-12 px-8"
                            disabled={!ready || active.length === 0 || busy}
                            onClick={tool.render}
                        >
                            <Scissors weight="bold" aria-hidden />
                            Make the short video
                        </Button>
                        {!ready && <p className="text-sm text-gray-600">Download the video engine above first.</p>}
                    </div>
                </section>
            )}

            {source && result && (
                <section className="panel space-y-5 p-4 sm:p-6">
                    <StepHeading step={3}>Check and download</StepHeading>
                    <video
                        src={result.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="mx-auto max-h-[22rem] w-full rounded-xl bg-black"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            className="h-12 px-8"
                            disabled={busy}
                            onClick={() => save(result.blob, `${source.file.name.replace(/\.[^.]+$/, '')}-short.mp4`)}
                        >
                            <DownloadSimple weight="bold" aria-hidden /> Download MP4
                        </Button>
                        <span className="font-mono text-xs text-gray-600 tabular-nums">
                            {formatClock(kept)} · {formatSize(result.blob.size)}
                            {source.info.hasAudio ? '' : ' · no sound'}
                        </span>
                    </div>
                </section>
            )}
        </div>
    );
}
