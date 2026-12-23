'use client';

import { useCallback, useEffect, useMemo, useState, type Ref } from 'react';
import { cn } from '@/lib/utils';
import { computePeaks } from '../lib/peaks';

const COLUMNS = 800;

interface TapeProps {
    channels: Float32Array[];
    /** A playhead the caller moves by setting its `left`. */
    headRef?: Ref<HTMLDivElement>;
    className?: string;
}

/** The sound drawn as a tape with its waveform. It keeps its colours in both themes. */
export function Tape({ channels, headRef, className }: TapeProps) {
    const outline = useMemo(() => {
        const peaks = computePeaks(channels, Math.ceil((channels[0]?.length ?? 0) / COLUMNS));
        let path = '';
        for (let column = 0; column < peaks.length / 2; column++) {
            const top = 50 - peaks[column * 2 + 1] * 46;
            const bottom = 50 - peaks[column * 2] * 46;
            path += `M${column + 0.5} ${top.toFixed(1)}V${Math.max(bottom, top + 0.6).toFixed(1)}`;
        }
        return path;
    }, [channels]);

    return (
        <div
            aria-hidden="true"
            className={cn('theme-fixed relative h-32 overflow-hidden rounded-sm bg-[#2b2723] shadow-md', className)}
        >
            <svg viewBox={`0 0 ${COLUMNS} 100`} preserveAspectRatio="none" className="h-full w-full text-[#f3ead8]">
                <path d={outline} stroke="currentColor" strokeWidth="1" />
            </svg>
            {headRef && <div ref={headRef} className="absolute inset-y-0 w-0.5 -translate-x-px bg-[#ff6b57]" />}
        </div>
    );
}

/** Above this a file is not decoded just to be drawn. */
const DRAW_LIMIT = 40 * 1024 * 1024;

/** A file as it is: the picture of a video, or the tape of a sound, with the browser's own player. */
export function FilePlayer({ file, video }: { file: File; video: boolean }) {
    const attach = useCallback(
        (node: HTMLMediaElement | null) => {
            if (!node) return;
            const url = URL.createObjectURL(file);
            node.src = url;
            return () => URL.revokeObjectURL(url);
        },
        [file],
    );
    const [drawn, setDrawn] = useState<{ file: File; channels: Float32Array[] } | null>(null);

    useEffect(() => {
        if (video || file.size > DRAW_LIMIT) return;
        let current = true;
        const context = new AudioContext();
        file.arrayBuffer()
            .then((bytes) => context.decodeAudioData(bytes))
            .then((audio) => {
                if (current) setDrawn({ file, channels: [audio.getChannelData(0)] });
            })
            // A format the browser cannot decode still plays or fails in the player below.
            .catch(() => undefined)
            .finally(() => void context.close());
        return () => {
            current = false;
        };
    }, [file, video]);

    if (video) {
        return (
            <video
                ref={attach}
                controls
                playsInline
                preload="metadata"
                aria-label={file.name}
                className="theme-fixed max-h-[28rem] w-full bg-[#141414] shadow-md"
            />
        );
    }
    return (
        <div className="space-y-3">
            {drawn?.file === file && <Tape channels={drawn.channels} />}
            <audio ref={attach} controls aria-label={file.name} className="w-full" />
        </div>
    );
}
