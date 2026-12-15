'use client';

import { useEffect, useRef } from 'react';
import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/features/audio-editor/lib/time';
import { cn } from '@/lib/utils';
import type { usePreview } from '../hooks/use-preview';

type Preview = ReturnType<typeof usePreview>;

interface PlayerProps {
    preview: Preview;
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
    const { playing, offset, position } = preview;
    useEffect(() => {
        const show = (time: number) => {
            if (timeRef.current) timeRef.current.textContent = formatTime(time);
            if (rangeRef.current && document.activeElement !== rangeRef.current) rangeRef.current.value = String(time);
        };
        show(offset);
        if (!playing) return;
        let frame = requestAnimationFrame(function tick() {
            show(position());
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing, offset, position]);
    return { timeRef, rangeRef };
}

const SEGMENT =
    'min-h-11 flex-1 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function Player({ preview, bypass, onBypass, loop, onLoop, videoUrl }: PlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const { timeRef, rangeRef } = useFollowPlayback(preview);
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
                    className="aspect-video w-full rounded-lg bg-ink object-contain"
                    aria-label="Video preview, silent; the sound plays with the effect"
                />
            )}
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    variant="outline"
                    className="w-28 gap-2"
                    onClick={() => (playing ? preview.pause() : preview.play(offset >= duration - 0.01 ? 0 : offset))}
                >
                    {playing ? (
                        <Pause className="size-4" weight="bold" aria-hidden="true" />
                    ) : (
                        <Play className="size-4" weight="bold" aria-hidden="true" />
                    )}
                    {playing ? 'Pause' : 'Play'}
                </Button>
                <p className="font-mono text-sm tabular-nums text-ink">
                    <span ref={timeRef}>{formatTime(offset)}</span>
                    <span className="text-gray-600"> / {formatTime(duration)}</span>
                </p>
                <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
                    <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={loop}
                        onChange={(event) => onLoop(event.target.checked)}
                    />
                    Loop
                </label>
            </div>
            <input
                ref={rangeRef}
                type="range"
                min={0}
                max={duration}
                step={0.01}
                defaultValue={offset}
                aria-label="Playback position"
                className="w-full accent-primary"
                onChange={(event) => preview.seek(Number(event.target.value))}
            />
            <div role="radiogroup" aria-label="Compare" className="flex gap-1 rounded-lg border border-gray-300 p-1">
                {[
                    { value: true, label: 'Original' },
                    { value: false, label: 'With effect' },
                ].map((option) => (
                    <button
                        key={option.label}
                        type="button"
                        role="radio"
                        aria-checked={bypass === option.value}
                        onClick={() => onBypass(option.value)}
                        className={cn(
                            SEGMENT,
                            bypass === option.value ? 'bg-solid text-white' : 'text-ink hover:bg-washi-deep',
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
