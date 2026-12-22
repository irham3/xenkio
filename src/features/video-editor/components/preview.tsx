'use client';

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { CaretLeft, CaretRight, Pause, Play } from '@phosphor-icons/react/dist/ssr';
import { aspectRatio, type CropRect, type Size } from '../lib/crop';
import { editFrame } from '../lib/plan';
import { formatTime } from '../lib/time';
import type { Edit, SourceInfo } from '../types';
import { CropOverlay } from './crop-overlay';

export interface PreviewHandle {
    toggle: () => void;
    seek: (time: number) => void;
    step: (frames: number) => void;
}

interface PreviewProps {
    src: string;
    info: SourceInfo;
    edit: Edit;
    current: number;
    onTime: (time: number) => void;
    onCrop: (crop: CropRect) => void;
}

const MAX_HEIGHT = 480;

/** Fits a frame of this shape inside the width available, under a height cap. */
function fit(frame: Size, width: number): Size {
    const height = Math.min(MAX_HEIGHT, (width * frame.height) / frame.width);
    return { width: (height * frame.width) / frame.height, height };
}

export const Preview = forwardRef<PreviewHandle, PreviewProps>(function Preview(
    { src, info, edit, current, onTime, onCrop },
    ref,
) {
    const boxRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const gainRef = useRef<GainNode | null>(null);
    const [width, setWidth] = useState(0);
    const [playing, setPlaying] = useState(false);
    const editRef = useRef(edit);
    useLayoutEffect(() => {
        editRef.current = edit;
    });

    // Above 100% the preview plays through a gain node, made on the first play that needs it
    const connectGain = () => {
        const element = videoRef.current;
        if (!element || gainRef.current || editRef.current.volume <= 1) return;
        const context = new AudioContext();
        const node = context.createGain();
        context.createMediaElementSource(element).connect(node).connect(context.destination);
        gainRef.current = node;
    };
    useEffect(() => {
        const element = videoRef.current;
        if (!element) return;
        element.muted = edit.muted;
        if (gainRef.current) {
            element.volume = 1;
            gainRef.current.gain.value = edit.volume;
        } else {
            element.volume = Math.min(1, edit.volume);
        }
    }, [edit.muted, edit.volume]);

    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (videoRef.current) videoRef.current.playbackRate = edit.speed;
    }, [edit.speed]);

    // Follow the playhead smoothly while playing, and stop at the out point
    useEffect(() => {
        if (!playing) return;
        let frame = 0;
        const tick = () => {
            const element = videoRef.current;
            if (!element) return;
            if (element.currentTime >= editRef.current.end) {
                element.pause();
                element.currentTime = editRef.current.end;
            }
            onTime(element.currentTime);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [playing, onTime]);

    const seek = (time: number) => {
        const element = videoRef.current;
        if (!element) return;
        const clamped = Math.max(0, Math.min(info.duration, time));
        element.currentTime = clamped;
        onTime(clamped);
    };

    const toggle = () => {
        const element = videoRef.current;
        if (!element) return;
        if (!element.paused) {
            element.pause();
            return;
        }
        const { start, end } = editRef.current;
        if (element.currentTime >= end - 0.05 || element.currentTime < start) element.currentTime = start;
        connectGain();
        element.play().catch(() => undefined);
    };

    const step = (frames: number) => {
        videoRef.current?.pause();
        seek(current + frames / info.frameRate);
    };

    useImperativeHandle(ref, () => ({ toggle, seek, step }));

    const frame = editFrame(info, edit);
    const display = width > 0 ? fit(frame, width) : { width: 0, height: 0 };
    const quarter = edit.rotation % 180 !== 0;
    const transform = `translate(-50%, -50%) scale(${edit.flipH ? -1 : 1}, ${edit.flipV ? -1 : 1}) rotate(${edit.rotation}deg)`;

    return (
        <div className="space-y-3">
            <div ref={boxRef} className="theme-fixed w-full bg-[#141414] shadow-md">
                <div
                    className="relative mx-auto overflow-hidden bg-black"
                    style={{ width: display.width, height: display.height }}
                >
                    <video
                        ref={videoRef}
                        src={src}
                        playsInline
                        preload="auto"
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onSeeked={(event) => onTime(event.currentTarget.currentTime)}
                        onClick={toggle}
                        className="absolute left-1/2 top-1/2 max-w-none"
                        style={{
                            width: quarter ? display.height : display.width,
                            height: quarter ? display.width : display.height,
                            transform,
                        }}
                    />
                    {edit.crop && display.width > 0 && (
                        <CropOverlay
                            crop={edit.crop}
                            frame={frame}
                            display={display}
                            ratio={aspectRatio(edit.aspect)}
                            onChange={onCrop}
                        />
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? 'Pause' : 'Play the cut'}
                    aria-keyshortcuts="Space"
                    className="grid size-11 place-items-center rounded-lg bg-solid text-white transition-colors hover:bg-solid-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    {playing ? <Pause weight="bold" className="size-5" /> : <Play weight="bold" className="size-5" />}
                </button>
                <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Back one frame"
                    aria-keyshortcuts="ArrowLeft"
                    className="grid size-11 place-items-center rounded-lg border border-gray-300 bg-surface text-ink transition-colors hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    <CaretLeft weight="bold" className="size-4" />
                </button>
                <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Forward one frame"
                    aria-keyshortcuts="ArrowRight"
                    className="grid size-11 place-items-center rounded-lg border border-gray-300 bg-surface text-ink transition-colors hover:bg-washi-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    <CaretRight weight="bold" className="size-4" />
                </button>
                <p className="ml-1 font-mono text-[0.9375rem] tabular-nums text-ink" aria-live="off">
                    {formatTime(current, 2)}
                    <span className="text-gray-600"> / {formatTime(info.duration, 2)}</span>
                </p>
            </div>
        </div>
    );
});
