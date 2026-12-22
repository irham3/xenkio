'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { AutoTrimScene } from './auto-trim-scene';
import { useId, useRef } from 'react';
import { DownloadSimple, Scissors } from '@phosphor-icons/react/dist/ssr';
import { DownloadRows } from '@/components/tools/download-rows';
import { Choices } from '@/components/tools/spread';
import { Slider } from '@/components/ui/slider';
import { formatClock } from '@/features/jump-cut/lib/clock';
import { formatSize } from '@/features/sound-recorder/lib/format';
import { useWakeLock } from '@/features/video-compressor/hooks/use-wake-lock';
import { save } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { useLeaveGuard } from '@/lib/leave-guard';
import { useAutoTrim } from '../hooks/use-auto-trim';
import { MIN_SEGMENT_SECONDS, targetOptions } from '../lib/select';
import { ActivityLine } from './activity-line';
import { Timeline } from './timeline';

export function AutoTrim() {
    const ready = useDownloaded('ffmpeg');
    const tool = useAutoTrim();
    const { source, target, segments, skipped, active, activity, error, result } = tool;
    const busy = activity !== null;
    const player = useRef<HTMLVideoElement>(null);
    const targetLabel = useId();

    useLeaveGuard(busy, tool.cancel);
    useWakeLock(busy);

    const dropzone = useDropzone({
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
                    title="Drop a long video here"
                    hint="MP4, MOV, WebM, MKV or M4V. It stays on this device"
                    action="Choose a video"
                    onFiles={([file]) => file && tool.open(file)}
                    sample={{ label: 'Try a short sample video', files: ['video'] }}
                    disabled={busy}
                    scene={<AutoTrimScene />}
                />
                {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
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
                        ref={player}
                        src={source.url}
                        controls
                        playsInline
                        preload="metadata"
                        aria-label={source.file.name}
                        className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
                    />
                    <Timeline
                        scores={source.scores}
                        duration={duration}
                        segments={segments}
                        skipped={skipped}
                        onToggle={toggle}
                    />
                    <p role="status" className="text-ink">
                        {active.length === 0
                            ? 'Nothing is kept. Press a part on the tape to bring it back.'
                            : `${active.length} ${active.length === 1 ? 'part' : 'parts'} kept: ${formatClock(duration)} becomes ${formatClock(kept)}. Press a part on the tape to leave it out.`}
                    </p>
                    <p className="text-[0.9375rem] text-gray-600">
                        The parts are picked for motion and sound, not for what is in them, so a quiet moment that
                        matters can be missed. Check the result.
                    </p>
                    <div className="space-y-2">
                        <p className="text-[0.9375rem] break-all text-gray-600">{source.file.name}</p>
                        <AddFiles dropzone={dropzone} label="Choose another video" disabled={busy} />
                    </div>
                </div>

                <div className="min-w-0 space-y-6 border-t border-dashed border-gray-300 pt-6 min-[54rem]:border-t-0 min-[54rem]:border-l min-[54rem]:pt-0 min-[54rem]:pl-8">
                    <section className="space-y-3">
                        <h2 className="text-xl font-semibold text-ink">How long</h2>
                        <Choices
                            legend="Common lengths"
                            name={targetLabel}
                            value={String(target)}
                            onChange={(value) => tool.changeTarget(Number(value))}
                            options={targetOptions(duration).map((option) => ({
                                value: String(option.seconds),
                                label: option.label,
                                disabled: busy,
                            }))}
                        />
                        <div className="space-y-1">
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="text-ink">Length of the short video</span>
                                <span className="text-gray-600 tabular-nums">{target} s</span>
                            </div>
                            <Slider
                                aria-label="Length of the short video"
                                className="py-3"
                                min={MIN_SEGMENT_SECONDS}
                                max={Math.max(MIN_SEGMENT_SECONDS + 1, Math.floor(duration * 0.9))}
                                step={1}
                                disabled={busy}
                                value={[target]}
                                onValueChange={([next]) => tool.changeTarget(next)}
                            />
                        </div>
                    </section>

                    {activity && <ActivityLine activity={activity} onCancel={tool.cancel} />}
                    <div className="space-y-2">
                        <button
                            type="button"
                            className={result ? 'btn-secondary w-full' : 'btn-primary min-h-12 w-full'}
                            disabled={!ready || active.length === 0 || busy}
                            onClick={tool.render}
                        >
                            <Scissors weight="bold" aria-hidden="true" className="size-4" />
                            Make the short video
                        </button>
                        {!ready && (
                            <p className="text-[0.9375rem] text-gray-600">Download the video engine above first.</p>
                        )}
                    </div>
                </div>
            </div>

            {result && (
                <section className="space-y-4 border-t border-dashed border-gray-300 pt-5">
                    <h2 className="text-xl font-semibold text-ink">Your short video</h2>
                    <video
                        src={result.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
                    />
                    <p className="text-ink">
                        {formatClock(duration)} became {formatClock(kept)}, {formatSize(result.blob.size)}
                        {source.info.hasAudio ? '' : ', no sound'}
                    </p>
                    <button
                        type="button"
                        className="btn-primary min-h-12 px-8"
                        disabled={busy}
                        onClick={() => save(result.blob, `${source.file.name.replace(/\.[^.]+$/, '')}-short.mp4`)}
                    >
                        <DownloadSimple weight="bold" aria-hidden="true" className="size-4" /> Download MP4
                    </button>
                </section>
            )}
        </div>
    );
}
