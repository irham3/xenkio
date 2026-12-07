'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Scissors } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { readFileDuration } from '../lib/duration';
import { MAX_CLIP, MIN_CLIP, type GifSettings } from '../lib/convert';

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

interface GifPreviewProps {
    file: File;
    settings: GifSettings;
    onChange: (update: Partial<GifSettings>) => void;
}

/** Plays the chosen part of one video and trims it. Only shown while a single video is queued. */
export function GifPreview({ file, settings, onChange }: GifPreviewProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [url, setUrl] = useState<string | null>(null);
    const [length, setLength] = useState<number | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        const objectUrl = URL.createObjectURL(file);
        let current = true;
        readFileDuration(file).then(
            (seconds) => {
                if (!current) return;
                setUrl(objectUrl);
                setLength(seconds);
                // Keep the clip inside the new video.
                onChange({ startTime: 0, duration: Math.min(settings.duration, seconds, MAX_CLIP) });
            },
            () => undefined,
        );
        return () => {
            current = false;
            URL.revokeObjectURL(objectUrl);
        };
        // The parent keys this component by file, so it mounts again for a new video.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [file]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        const stopAtEnd = () => {
            if (video.currentTime >= settings.startTime + settings.duration) {
                video.pause();
                video.currentTime = settings.startTime;
            }
        };
        video.addEventListener('timeupdate', stopAtEnd);
        return () => video.removeEventListener('timeupdate', stopAtEnd);
    }, [settings.startTime, settings.duration]);

    const toggle = () => {
        const video = videoRef.current;
        if (!video) return;
        if (isPlaying) video.pause();
        else {
            video.currentTime = settings.startTime;
            video.play().catch(() => setIsPlaying(false));
        }
    };

    return (
        <div className="panel overflow-hidden">
            <div className="relative aspect-video theme-fixed bg-ink">
                {url && (
                    <video
                        ref={videoRef}
                        src={url}
                        className="h-full w-full object-contain"
                        muted
                        playsInline
                        onEnded={() => setIsPlaying(false)}
                        onPause={() => setIsPlaying(false)}
                        onPlay={() => setIsPlaying(true)}
                    />
                )}
                <button
                    type="button"
                    onClick={toggle}
                    aria-label={isPlaying ? 'Pause preview' : 'Play selected range'}
                    className="group absolute inset-0 flex items-center justify-center"
                >
                    <div
                        className={cn(
                            'rounded-full bg-black/40 p-3 transition group-hover:bg-black/60',
                            isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100',
                        )}
                    >
                        {isPlaying ? (
                            <Pause className="h-6 w-6 text-white" weight="duotone" />
                        ) : (
                            <Play className="ml-0.5 h-6 w-6 text-white" weight="duotone" />
                        )}
                    </div>
                </button>
            </div>

            {length !== null && (
                <div className="border-t border-gray-200 px-4 py-3">
                    <div className="mb-2 flex items-center gap-2">
                        <Scissors className="h-3.5 w-3.5 text-gray-500" weight="duotone" />
                        <span className="text-xs font-medium text-gray-600">Trim</span>
                        <span className="ml-auto font-mono text-xs text-gray-500">
                            {formatTime(settings.startTime)} – {formatTime(settings.startTime + settings.duration)} /{' '}
                            {formatTime(length)}
                        </span>
                    </div>
                    <div className="relative h-8 cursor-pointer overflow-hidden rounded-lg bg-gray-100">
                        <div
                            className="absolute bottom-0 top-0 border-x-2 border-primary-400 bg-primary-100"
                            style={{
                                left: `${(settings.startTime / length) * 100}%`,
                                width: `${(settings.duration / length) * 100}%`,
                            }}
                        />
                        <input
                            type="range"
                            aria-label="Clip start time"
                            min={0}
                            max={Math.max(0, length - MIN_CLIP)}
                            step={0.1}
                            value={settings.startTime}
                            onChange={(e) => {
                                const start = parseFloat(e.target.value);
                                onChange({
                                    startTime: start,
                                    duration: Math.max(MIN_CLIP, Math.min(settings.duration, length - start)),
                                });
                                if (videoRef.current) videoRef.current.currentTime = start;
                            }}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        />
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                        <label htmlFor="gif-preview-duration" className="text-xs text-gray-600">
                            Duration:
                        </label>
                        <input
                            id="gif-preview-duration"
                            type="range"
                            min={MIN_CLIP}
                            max={Math.max(MIN_CLIP, Math.min(MAX_CLIP, length - settings.startTime))}
                            step={0.5}
                            value={settings.duration}
                            onChange={(e) => onChange({ duration: parseFloat(e.target.value) })}
                            className="h-1.5 flex-1 accent-primary-600"
                        />
                        <span className="w-10 text-right font-mono text-xs text-gray-600">
                            {settings.duration.toFixed(1)}s
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
