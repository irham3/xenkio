'use client';

import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { formatTime } from '../lib/time';

interface TimelineProps {
    duration: number;
    start: number;
    end: number;
    current: number;
    /** Where a lossless cut would really start, when that differs from `start`. */
    losslessStart: number | null;
    thumbnails: string[];
    /** Shortest cut allowed, in seconds. */
    minLength: number;
    onChange: (start: number, end: number) => void;
    onSeek: (time: number) => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Filmstrip with in and out handles, a playhead and the lossless start marker. */
export function Timeline({
    duration,
    start,
    end,
    current,
    losslessStart,
    thumbnails,
    minLength,
    onChange,
    onSeek,
}: TimelineProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const percent = (time: number) => `${(time / duration) * 100}%`;

    const timeAt = (clientX: number) => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0) return 0;
        return clamp(((clientX - rect.left) / rect.width) * duration, 0, duration);
    };

    const setIn = (time: number) => onChange(clamp(time, 0, end - minLength), end);
    const setOut = (time: number) => onChange(start, clamp(time, start + minLength, duration));

    const startDrag = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus();
    };
    const drag = (which: 'in' | 'out') => (event: PointerEvent<HTMLDivElement>) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const time = timeAt(event.clientX);
        if (which === 'in') setIn(time);
        else setOut(time);
        onSeek(time);
    };

    const nudge = (which: 'in' | 'out') => (event: KeyboardEvent<HTMLDivElement>) => {
        const step = event.shiftKey ? 1 : 0.1;
        const value = which === 'in' ? start : end;
        const keys: Record<string, number> = {
            ArrowLeft: value - step,
            ArrowDown: value - step,
            ArrowRight: value + step,
            ArrowUp: value + step,
            Home: 0,
            End: duration,
        };
        if (!(event.key in keys)) return;
        event.preventDefault();
        event.stopPropagation();
        if (which === 'in') setIn(keys[event.key]);
        else setOut(keys[event.key]);
    };

    const seekOnTrack = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onSeek(timeAt(event.clientX));
    };
    const scrub = (event: PointerEvent<HTMLDivElement>) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) onSeek(timeAt(event.clientX));
    };

    const handle = (which: 'in' | 'out') => {
        const value = which === 'in' ? start : end;
        return (
            <div
                role="slider"
                tabIndex={0}
                aria-label={which === 'in' ? 'In point' : 'Out point'}
                aria-valuemin={which === 'in' ? 0 : start + minLength}
                aria-valuemax={which === 'in' ? end - minLength : duration}
                aria-valuenow={Number(value.toFixed(2))}
                aria-valuetext={formatTime(value)}
                aria-keyshortcuts={which === 'in' ? 'I' : 'O'}
                onPointerDown={startDrag}
                onPointerMove={drag(which)}
                onKeyDown={nudge(which)}
                className={cn(
                    'group absolute inset-y-0 z-20 flex w-11 cursor-ew-resize touch-none select-none items-stretch focus-visible:outline-none',
                    which === 'in' ? '-translate-x-full justify-end' : 'justify-start',
                )}
                style={{ left: percent(value) }}
            >
                <span
                    className={cn(
                        'grid w-3.5 place-items-center bg-solid transition-colors group-focus-visible:ring-2 group-focus-visible:ring-primary group-focus-visible:ring-offset-2',
                        which === 'in' ? 'rounded-l-md' : 'rounded-r-md',
                    )}
                >
                    <span className="h-5 w-0.5 rounded-full bg-white/80" />
                </span>
            </div>
        );
    };

    return (
        <div className="space-y-2">
            <div className="px-5">
                <div
                    ref={trackRef}
                    onPointerDown={seekOnTrack}
                    onPointerMove={scrub}
                    className="relative h-16 cursor-pointer touch-none select-none rounded-md bg-gray-200"
                >
                    {/* Filmstrip */}
                    <div className="absolute inset-0 flex overflow-hidden rounded-md" aria-hidden="true">
                        {thumbnails.map((src, i) => (
                            // eslint-disable-next-line @next/next/no-img-element -- data URLs drawn in the page
                            <img
                                key={i}
                                src={src}
                                alt=""
                                className="h-full min-w-0 flex-1 object-cover"
                                draggable={false}
                            />
                        ))}
                    </div>
                    {/* Outside the cut is dimmed */}
                    <div
                        className="absolute inset-y-0 left-0 rounded-l-md bg-black/60"
                        style={{ width: percent(start) }}
                        aria-hidden="true"
                    />
                    <div
                        className="absolute inset-y-0 right-0 rounded-r-md bg-black/60"
                        style={{ width: `${100 - (end / duration) * 100}%` }}
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute inset-y-0 border-y-[3px] border-(--color-solid)"
                        style={{ left: percent(start), width: percent(end - start) }}
                        aria-hidden="true"
                    />
                    {losslessStart !== null && Math.abs(losslessStart - start) > 0.01 && (
                        <div
                            className="pointer-events-none absolute -bottom-2 -top-2 z-10 border-l-2 border-dashed border-amber-500"
                            style={{ left: percent(losslessStart) }}
                            aria-hidden="true"
                        />
                    )}
                    <div
                        className="pointer-events-none absolute -bottom-1 -top-1 z-10 w-0.5 -translate-x-1/2 rounded-full bg-white outline outline-1 outline-black/50"
                        style={{ left: percent(current) }}
                        aria-hidden="true"
                    />
                    {handle('in')}
                    {handle('out')}
                </div>
            </div>
            <div
                className="flex justify-between px-5 font-mono text-[0.9375rem] tabular-nums text-gray-600"
                aria-hidden="true"
            >
                {[0, 0.25, 0.5, 0.75, 1].map((at) => (
                    <span key={at}>{formatTime(duration * at)}</span>
                ))}
            </div>
        </div>
    );
}
