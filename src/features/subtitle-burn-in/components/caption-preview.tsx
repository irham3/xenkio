'use client';

import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import { Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/features/audio-editor/lib/time';
import { cueAt, type Cue } from '../lib/cues';
import {
    CAPTION_FONT,
    EDGE_MARGIN,
    EM_PER_SIZE,
    SIDE_MARGIN,
    shownCues,
    shownText,
    type CaptionStyle,
} from '../lib/style';
import type { VideoSize } from '../hooks/use-captions';

interface CaptionPreviewProps {
    videoRef: RefObject<HTMLVideoElement | null>;
    url: string;
    size: VideoSize | null;
    onSize: (size: VideoSize) => void;
    cues: Cue[];
    style: CaptionStyle;
    language: string;
    /** Reports the playback time, for the list to follow along. */
    onTime: (time: number) => void;
}

const JUSTIFY = { bottom: 'flex-end', middle: 'center', top: 'flex-start' } as const;

/** The text drawn like the burned-in result: same font, size share, margins, box or outline. */
function captionCss(style: CaptionStyle): CSSProperties {
    const em = style.size * EM_PER_SIZE;
    const base: CSSProperties = {
        fontFamily: `'${CAPTION_FONT}', sans-serif`,
        fontSize: `${em}cqh`,
        lineHeight: 1.2,
        color: style.color,
        whiteSpace: 'pre-line',
    };
    if (style.look === 'box') {
        const pad = `${style.size * 0.22}cqh`;
        return {
            ...base,
            background: 'rgb(0 0 0 / 0.62)',
            // Inline padding grows the box past the line, as libass grows it past the text
            padding: pad,
            boxDecorationBreak: 'clone',
            WebkitBoxDecorationBreak: 'clone',
        };
    }
    const outline = style.size * (style.look === 'words' ? 0.1 : 0.08);
    return {
        ...base,
        // A stroke is centred on the edge, so twice the width leaves the same outline outside the letters
        WebkitTextStroke: `${outline * 2}cqh #000`,
        paintOrder: 'stroke fill',
        textShadow: `${style.size * 0.04}cqh ${style.size * 0.04}cqh 0 rgb(0 0 0 / 0.5)`,
    };
}

/** The video with the captions drawn over it at the playback time, as they will look once burned in. */
export function CaptionPreview({ videoRef, url, size, onSize, cues, style, language, onTime }: CaptionPreviewProps) {
    const [time, setTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [playing, setPlaying] = useState(false);

    // Follows every frame while playing; the timeupdate event alone fires only a few times a second
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        let frame = 0;
        const tick = () => {
            setTime(video.currentTime);
            onTime(video.currentTime);
            if (!video.paused) frame = requestAnimationFrame(tick);
        };
        const start = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(tick);
        };
        const sync = () => setPlaying(!video.paused);
        video.addEventListener('play', sync);
        video.addEventListener('pause', sync);
        video.addEventListener('play', start);
        video.addEventListener('seeked', start);
        video.addEventListener('timeupdate', start);
        return () => {
            cancelAnimationFrame(frame);
            video.removeEventListener('play', sync);
            video.removeEventListener('pause', sync);
            video.removeEventListener('play', start);
            video.removeEventListener('seeked', start);
            video.removeEventListener('timeupdate', start);
        };
    }, [videoRef, onTime]);

    const cue = cueAt(shownCues(cues, style.look), time);
    const ratio = size ? size.width / size.height : 16 / 9;

    const toggle = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) void video.play();
        else video.pause();
    };

    // Own controls below the picture: the browser's would sit over the captions being checked
    return (
        <div className="space-y-3">
            <div
                className="relative mx-auto overflow-hidden rounded-lg bg-black"
                style={{ aspectRatio: ratio, width: `min(100%, calc(70vh * ${ratio}))`, containerType: 'size' }}
            >
                <video
                    ref={videoRef}
                    src={`${url}#t=0.001`}
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 size-full object-contain"
                    onClick={toggle}
                    onLoadedMetadata={(event) => {
                        const { videoWidth, videoHeight, duration: length } = event.currentTarget;
                        if (videoWidth && videoHeight) onSize({ width: videoWidth, height: videoHeight });
                        setDuration(Number.isFinite(length) ? length : 0);
                    }}
                />
                {cue && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex flex-col items-center text-center"
                        style={{
                            justifyContent: JUSTIFY[style.placement],
                            padding: `${EDGE_MARGIN * 100}cqh ${SIDE_MARGIN * 100}cqw`,
                        }}
                    >
                        <p className="max-w-full text-balance">
                            <span style={captionCss(style)}>{shownText(cue.text, style.look, language)}</span>
                        </p>
                    </div>
                )}
            </div>
            <div className="flex items-center gap-3">
                <Button type="button" variant="outline" className="min-w-24 gap-2" onClick={toggle}>
                    {playing ? (
                        <Pause className="size-4" weight="bold" aria-hidden="true" />
                    ) : (
                        <Play className="size-4" weight="bold" aria-hidden="true" />
                    )}
                    {playing ? 'Pause' : 'Play'}
                </Button>
                <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.01}
                    value={Math.min(time, duration || 0)}
                    onChange={(event) => {
                        const video = videoRef.current;
                        if (video) video.currentTime = Number(event.target.value);
                    }}
                    aria-label="Playback position"
                    aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
                    className="min-w-0 flex-1 accent-[var(--color-solid)]"
                />
                <span className="shrink-0 font-mono text-xs tabular-nums text-gray-600">
                    {formatTime(time)} / {formatTime(duration)}
                </span>
            </div>
        </div>
    );
}
