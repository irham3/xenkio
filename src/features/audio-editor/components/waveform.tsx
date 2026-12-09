'use client';

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type KeyboardEvent,
    type PointerEvent,
} from 'react';
import { FRAMES_PER_PEAK, peakRange } from '../lib/peaks';
import { regionBetween, type Region } from '../lib/region';
import { formatTime } from '../lib/time';

const RULER = 22;
/** Distance from an edge, in px, where a selection drag starts scrolling, and how far each move scrolls. */
const EDGE = 16;
const TICK_STEPS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
/** Labels on the ruler are kept at least this far apart. */
const MIN_TICK_GAP = 72;

interface WaveformProps {
    peaks: Float32Array | null;
    duration: number;
    sampleRate: number;
    /** Screen pixels per second of audio. */
    pxPerSecond: number;
    selection: Region | null;
    playhead: number;
    /** Live position while playing, read every frame. */
    livePosition: () => number | null;
    playing: boolean;
    onSeek: (time: number) => void;
    onSelect: (region: Region | null) => void;
    onWidth: (width: number) => void;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
    height: number;
    /** Id of the element that lists the keyboard shortcuts. */
    describedBy?: string;
}

interface Palette {
    wave: string;
    dim: string;
    axis: string;
    label: string;
}

function readPalette(element: HTMLElement): Palette {
    const style = getComputedStyle(element);
    const value = (name: string) => style.getPropertyValue(name).trim();
    return {
        wave: value('--color-ink'),
        dim: value('--color-gray-400'),
        axis: value('--color-gray-200'),
        label: value('--color-gray-600'),
    };
}

/** Re-reads the theme colours whenever the page switches between light and dark. */
function usePalette(ref: React.RefObject<HTMLElement | null>): Palette | null {
    const [palette, setPalette] = useState<Palette | null>(null);
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const update = () => setPalette(readPalette(element));
        update();
        const observer = new MutationObserver(update);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
        return () => observer.disconnect();
    }, [ref]);
    return palette;
}

/**
 * Zoomable waveform. The canvas is only as wide as the view and redraws the visible part on scroll, so long audio
 * at deep zoom costs no more than short audio. Dragging selects, a click moves the playhead.
 */
export function Waveform({
    peaks,
    duration,
    sampleRate,
    pxPerSecond,
    selection,
    playhead,
    livePosition,
    playing,
    onSeek,
    onSelect,
    onWidth,
    onKeyDown,
    height,
    describedBy,
}: WaveformProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const headRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{ anchor: number; moved: boolean } | null>(null);
    const [view, setView] = useState({ left: 0, width: 0 });
    const palette = usePalette(scrollRef);
    const totalWidth = Math.max(view.width, Math.ceil(duration * pxPerSecond));

    useLayoutEffect(() => {
        const element = scrollRef.current;
        if (!element) return;
        const measure = () => {
            setView({ left: element.scrollLeft, width: element.clientWidth });
            onWidth(element.clientWidth);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, [onWidth]);

    // Draw the visible stretch of the waveform and the time ruler
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !palette || view.width === 0) return;
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.round(view.width * ratio);
        canvas.height = Math.round(height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, view.width, height);

        const waveTop = RULER;
        const waveHeight = height - RULER;
        const middle = waveTop + waveHeight / 2;
        ctx.fillStyle = palette.axis;
        ctx.fillRect(0, RULER - 1, view.width, 1);
        ctx.fillRect(0, Math.round(middle), view.width, 1);

        // Ruler ticks at the smallest step whose labels do not collide
        const step = TICK_STEPS.find((s) => s * pxPerSecond >= MIN_TICK_GAP) ?? 3600;
        const firstTick = Math.floor(view.left / pxPerSecond / step) * step;
        ctx.font = `11px ${getComputedStyle(canvas).fontFamily}`;
        ctx.textBaseline = 'middle';
        for (let t = firstTick; t <= (view.left + view.width) / pxPerSecond && t <= duration; t += step) {
            const x = Math.round(t * pxPerSecond - view.left) + 0.5;
            ctx.fillStyle = palette.axis;
            ctx.fillRect(x, RULER - 6, 1, 5);
            ctx.fillStyle = palette.label;
            ctx.fillText(formatTime(t, step < 1 ? 2 : 0), x + 4, RULER / 2 - 1);
        }

        if (!peaks) return;
        const peaksPerPixel = sampleRate / FRAMES_PER_PEAK / pxPerSecond;
        const endX = Math.min(view.width, duration * pxPerSecond - view.left);
        const inSelection = (time: number) => !selection || (time >= selection.start && time <= selection.end);
        for (let x = 0; x < endX; x++) {
            const first = (view.left + x) * peaksPerPixel;
            const [min, max] = peakRange(peaks, first, first + peaksPerPixel);
            const top = middle - Math.min(1, max) * (waveHeight / 2 - 2);
            const bottom = middle - Math.max(-1, min) * (waveHeight / 2 - 2);
            ctx.fillStyle = inSelection((view.left + x) / pxPerSecond) ? palette.wave : palette.dim;
            ctx.fillRect(x, top, 1, Math.max(1, bottom - top));
        }
    }, [peaks, palette, view, height, pxPerSecond, sampleRate, duration, selection]);

    // While playing, move the playhead every frame without re-rendering React, and keep it in view
    useEffect(() => {
        const head = headRef.current;
        const scroller = scrollRef.current;
        if (!head || !scroller) return;
        const place = (time: number) => {
            head.style.transform = `translateX(${time * pxPerSecond}px)`;
        };
        place(playhead);
        if (!playing) return;
        let frame = requestAnimationFrame(function tick() {
            const time = livePosition();
            if (time !== null) {
                place(time);
                const x = time * pxPerSecond;
                if (x > scroller.scrollLeft + scroller.clientWidth - 24 || x < scroller.scrollLeft) {
                    scroller.scrollLeft = Math.max(0, x - 24);
                }
            }
            frame = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(frame);
    }, [playing, playhead, pxPerSecond, livePosition]);

    const timeAt = useCallback(
        (clientX: number) => {
            const scroller = scrollRef.current;
            if (!scroller) return 0;
            const x = clientX - scroller.getBoundingClientRect().left + scroller.scrollLeft;
            return Math.max(0, Math.min(duration, x / pxPerSecond));
        },
        [duration, pxPerSecond],
    );

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { anchor: timeAt(event.clientX), moved: false };
    };
    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        const scroller = scrollRef.current;
        if (!drag || !scroller) return;
        // Dragging past either edge scrolls, so a selection can run beyond the visible stretch
        const rect = scroller.getBoundingClientRect();
        if (event.clientX > rect.right - EDGE) scroller.scrollLeft += EDGE;
        else if (event.clientX < rect.left + EDGE) scroller.scrollLeft -= EDGE;
        const region = regionBetween(drag.anchor, timeAt(event.clientX), duration);
        if (region) {
            drag.moved = true;
            onSelect(region);
        }
    };
    const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        dragRef.current = null;
        if (!drag) return;
        if (!drag.moved) {
            onSelect(null);
            onSeek(timeAt(event.clientX));
        } else {
            onSeek(Math.min(drag.anchor, timeAt(event.clientX)));
        }
    };

    return (
        <div
            ref={scrollRef}
            onScroll={(event) => {
                const left = event.currentTarget.scrollLeft;
                setView((prev) => (prev.left === left ? prev : { ...prev, left }));
            }}
            className="relative overflow-x-auto overflow-y-hidden rounded-lg border border-gray-200 bg-washi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            style={{ height: height + 2 }}
            tabIndex={0}
            role="slider"
            data-waveform=""
            aria-label="Playhead position. Drag on the waveform to select."
            aria-describedby={describedBy}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration * 100) / 100}
            aria-valuenow={playing ? undefined : Math.round(playhead * 100) / 100}
            aria-valuetext={playing ? 'Playing' : formatTime(playhead)}
            onKeyDown={onKeyDown}
        >
            <div
                className="relative h-full cursor-text select-none"
                style={{ width: totalWidth }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => (dragRef.current = null)}
            >
                <canvas
                    ref={canvasRef}
                    aria-hidden="true"
                    className="pointer-events-none sticky left-0 top-0 block font-mono"
                    style={{ width: view.width, height }}
                />
                {selection && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 border-x-2 border-primary-600 bg-primary-500/20"
                        style={{
                            top: RULER,
                            left: selection.start * pxPerSecond,
                            width: Math.max(2, (selection.end - selection.start) * pxPerSecond),
                        }}
                    />
                )}
                <div
                    ref={headRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 h-full w-0.5 -translate-x-px bg-ink"
                >
                    <span className="absolute -left-1 top-0 size-2.5 rounded-full bg-ink" />
                </div>
                {/* Touch: the wave selects and only scrolls the page; the ruler above it pans sideways */}
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 touch-pan-y" style={{ top: RULER }} />
            </div>
        </div>
    );
}
