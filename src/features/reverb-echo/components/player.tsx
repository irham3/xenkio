'use client';

import { useEffect, useRef, type Ref } from 'react';
import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { Tape } from '@/features/audio-editor/components/tape';
import { formatTime } from '@/features/audio-editor/lib/time';
import { cn } from '@/lib/utils';
import type { usePreview } from '../hooks/use-preview';

type Preview = ReturnType<typeof usePreview>;

export interface PlayerProps {
    preview: Preview;
    channels: Float32Array[];
    bypass: boolean;
    onBypass: (bypass: boolean) => void;
    loop: boolean;
    onLoop: (loop: boolean) => void;
    /** Object URL of the video, shown muted and kept in step with the sound. */
    videoUrl: string | null;
}

/** Follows playback every frame through refs, so the rest of the tool does not re-render 60 times a second. */
function useFollowPlayback(preview: Preview) {
    const timeRef = useRef<HTMLSpanElement>(null);
    const rangeRef = useRef<HTMLInputElement>(null);
    const headRef = useRef<HTMLDivElement>(null);
    const { playing, offset, position, duration } = preview;
    useEffect(() => {
        const show = (time: number) => {
            if (timeRef.current) timeRef.current.textContent = formatTime(time, 0);
            if (headRef.current) headRef.current.style.left = `${duration > 0 ? (time / duration) * 100 : 0}%`;
            if (rangeRef.current) rangeRef.current.value = String(time);
        };
        show(offset);
        if (!playing) return;
        let frame = requestAnimationFrame(function tick() {
            show(position());
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing, offset, position, duration]);
    return { timeRef, rangeRef, headRef };
}

interface ScrubberProps {
    preview: Preview;
    channels: Float32Array[];
    headRef: Ref<HTMLDivElement>;
    rangeRef: Ref<HTMLInputElement>;
    className: string;
}

/** The waveform is the position slider: a click, a drag or the arrow keys move the playhead. */
function Scrubber({ preview, channels, headRef, rangeRef, className }: ScrubberProps) {
    return (
        <div className="relative rounded-sm outline-offset-2 outline-primary has-focus-visible:outline-2">
            <Tape channels={channels} headRef={headRef} className={className} />
            <input
                ref={rangeRef}
                type="range"
                min={0}
                max={preview.duration}
                step={0.01}
                defaultValue={preview.offset}
                aria-label="Playback position"
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={(event) => preview.seek(Number(event.target.value))}
            />
        </div>
    );
}

function Picture({
    preview,
    url,
    loop,
    className,
}: {
    preview: Preview;
    url: string;
    loop: boolean;
    className: string;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const { playing, offset, position } = preview;

    // The picture follows the sound: it starts, stops and jumps with it
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = playing ? position() : offset;
        if (playing) void video.play().catch(() => undefined);
        else video.pause();
    }, [playing, offset, position]);

    return (
        <video
            ref={videoRef}
            src={`${url}#t=0.001`}
            muted
            playsInline
            loop={loop}
            preload="metadata"
            className={cn('theme-fixed aspect-video bg-[#141414] object-contain', className)}
            aria-label="Video preview, silent; the sound plays with the effect"
        />
    );
}

function PlayButton({ preview, compact = false }: { preview: Preview; compact?: boolean }) {
    const { playing, offset, duration } = preview;
    const Icon = playing ? Pause : Play;
    const label = playing ? 'Pause' : 'Play';
    return (
        <button
            type="button"
            aria-label={compact ? label : undefined}
            className={cn('btn-secondary shrink-0', compact ? 'size-11 px-0' : 'w-26 px-4')}
            onClick={() => (playing ? preview.pause() : preview.play(offset >= duration - 0.01 ? 0 : offset))}
        >
            <Icon className="size-4" weight="bold" aria-hidden="true" />
            {!compact && label}
        </button>
    );
}

export function Player({ preview, channels, bypass, onBypass, loop, onLoop, videoUrl }: PlayerProps) {
    const { timeRef, rangeRef, headRef } = useFollowPlayback(preview);

    return (
        <div className="space-y-3">
            {videoUrl && <Picture preview={preview} url={videoUrl} loop={loop} className="w-full shadow-md" />}
            <Scrubber
                preview={preview}
                channels={channels}
                headRef={headRef}
                rangeRef={rangeRef}
                className={videoUrl ? 'h-14' : 'h-22'}
            />
            <div className="flex items-center justify-between gap-2">
                <PlayButton preview={preview} />
                <p className="whitespace-nowrap text-ink tabular-nums">
                    <span ref={timeRef}>{formatTime(preview.offset, 0)}</span>
                    <span className="text-gray-600"> / {formatTime(preview.duration, 0)}</span>
                </p>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                    <input
                        type="checkbox"
                        className="size-[1.125rem] accent-primary"
                        checked={loop}
                        onChange={(event) => onLoop(event.target.checked)}
                    />
                    Loop
                </label>
            </div>
            <Choices
                legend="Listen to"
                name="reverb-compare"
                value={bypass ? 'original' : 'effect'}
                onChange={(value) => onBypass(value === 'original')}
                options={[
                    { value: 'original', label: 'Original' },
                    { value: 'effect', label: 'With effect' },
                ]}
            />
        </div>
    );
}

type MiniPlayerProps = Omit<PlayerProps, 'onLoop'>;

/** The player on one line, for the bar at the bottom of a phone. */
export function MiniPlayer({ preview, channels, bypass, onBypass, loop, videoUrl }: MiniPlayerProps) {
    const { rangeRef, headRef } = useFollowPlayback(preview);

    return (
        <>
            <PlayButton preview={preview} compact />
            {videoUrl && <Picture preview={preview} url={videoUrl} loop={loop} className="h-11 shrink-0" />}
            <div className={cn('min-w-0 flex-1', videoUrl && 'max-[24rem]:hidden')}>
                <Scrubber
                    preview={preview}
                    channels={channels}
                    headRef={headRef}
                    rangeRef={rangeRef}
                    className="h-11"
                />
            </div>
            <button
                type="button"
                aria-label={`Listening ${bypass ? 'to the original' : 'with the effect'}. Switch`}
                className="btn-secondary ml-auto shrink-0 px-3 whitespace-nowrap"
                onClick={() => onBypass(!bypass)}
            >
                {bypass ? 'Original' : 'With effect'}
            </button>
        </>
    );
}
