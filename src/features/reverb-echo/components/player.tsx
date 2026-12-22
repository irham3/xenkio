'use client';

import { useEffect, useRef } from 'react';
import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { Tape } from '@/features/audio-editor/components/tape';
import { formatTime } from '@/features/audio-editor/lib/time';
import type { usePreview } from '../hooks/use-preview';

type Preview = ReturnType<typeof usePreview>;

interface PlayerProps {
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
            if (timeRef.current) timeRef.current.textContent = formatTime(time);
            if (headRef.current) headRef.current.style.left = `${duration > 0 ? (time / duration) * 100 : 0}%`;
            if (rangeRef.current && document.activeElement !== rangeRef.current) rangeRef.current.value = String(time);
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

export function Player({ preview, channels, bypass, onBypass, loop, onLoop, videoUrl }: PlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const { timeRef, rangeRef, headRef } = useFollowPlayback(preview);
    const { playing, offset, duration, position } = preview;

    // The picture follows the sound: it starts, stops and jumps with it
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = playing ? position() : offset;
        if (playing) void video.play().catch(() => undefined);
        else video.pause();
    }, [playing, offset, position]);

    return (
        <div className="space-y-3">
            {videoUrl && (
                <video
                    ref={videoRef}
                    src={`${videoUrl}#t=0.001`}
                    muted
                    playsInline
                    loop={loop}
                    preload="metadata"
                    className="theme-fixed aspect-video w-full bg-[#141414] object-contain shadow-md"
                    aria-label="Video preview, silent; the sound plays with the effect"
                />
            )}
            <Tape channels={channels} headRef={headRef} />
            <input
                ref={rangeRef}
                type="range"
                min={0}
                max={duration}
                step={0.01}
                defaultValue={offset}
                aria-label="Playback position"
                className="h-8 w-full accent-primary"
                onChange={(event) => preview.seek(Number(event.target.value))}
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                    type="button"
                    className="btn-secondary w-28"
                    onClick={() => (playing ? preview.pause() : preview.play(offset >= duration - 0.01 ? 0 : offset))}
                >
                    {playing ? (
                        <Pause className="size-4" weight="bold" aria-hidden="true" />
                    ) : (
                        <Play className="size-4" weight="bold" aria-hidden="true" />
                    )}
                    {playing ? 'Pause' : 'Play'}
                </button>
                <p className="text-ink tabular-nums">
                    <span ref={timeRef}>{formatTime(offset)}</span>
                    <span className="text-gray-600"> / {formatTime(duration)}</span>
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
                showLegend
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
