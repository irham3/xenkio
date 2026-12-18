'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { SCALE_RANGE } from '../constants';
import {
    drawComposite,
    drawnSize,
    footOf,
    hitTest,
    resize,
    toWorld,
    type Layers,
    type Look,
    type Patch,
    type Placement,
    type Point,
} from '../lib/composite';

interface StageProps {
    layers: Layers;
    placement: Placement;
    look: Look;
    /** The fully blended subject, when it is ready for this placement. */
    patch: Patch | null;
    onChange: (placement: Placement) => void;
}

type Drag = { mode: 'move'; offset: Point } | { mode: 'scale'; foot: Point; startDistance: number; startScale: number };

/** Handle radius in screen pixels; the hit area is larger for fingers. */
const HANDLE = 9;
const HANDLE_HIT = 22;
/** Share of the window height the preview may fill; smaller on phones, where it stays pinned above the settings. */
const MAX_VIEW_HEIGHT = 0.7;
const PINNED_VIEW_HEIGHT = 0.42;
const WIDE = '(min-width: 64rem)';

const clamp = (value: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, value));

export function Stage({ layers, placement, look, patch, onChange }: StageProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const dragRef = useRef<Drag | null>(null);
    const [view, setView] = useState({ width: 0, height: 0 });
    const [dragging, setDragging] = useState(false);
    const [announcement, setAnnouncement] = useState('');
    const { background } = layers;

    // Fit the background into the available width and at most 70 % of the window height.
    useEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        const fit = () => {
            const scale = Math.min(
                box.clientWidth / background.width,
                (window.innerHeight * (window.matchMedia(WIDE).matches ? MAX_VIEW_HEIGHT : PINNED_VIEW_HEIGHT)) /
                    background.height,
            );
            setView({ width: Math.floor(background.width * scale), height: Math.floor(background.height * scale) });
        };
        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(box);
        window.addEventListener('resize', fit);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', fit);
        };
    }, [background.width, background.height]);

    const viewScale = view.width / background.width;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !view.width) return;
        const frame = requestAnimationFrame(() => {
            const ratio = window.devicePixelRatio || 1;
            canvas.width = Math.round(view.width * ratio);
            canvas.height = Math.round(view.height * ratio);
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const out = viewScale * ratio;
            drawComposite(ctx, layers, placement, look, out, patch);

            // Outline and resize handle, drawn on the preview only.
            const size = drawnSize(layers.subject, background, placement.scale);
            const corners = [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1],
            ].map(([sx, sy]) => toWorld({ x: (sx * size.width) / 2, y: (sy * size.height) / 2 }, placement));
            ctx.save();
            ctx.setTransform(out, 0, 0, out, 0, 0);
            ctx.beginPath();
            corners.forEach((corner, index) =>
                index ? ctx.lineTo(corner.x, corner.y) : ctx.moveTo(corner.x, corner.y),
            );
            ctx.closePath();
            ctx.lineWidth = 3 / viewScale;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.stroke();
            ctx.setLineDash([6 / viewScale, 5 / viewScale]);
            ctx.lineWidth = 1.5 / viewScale;
            ctx.strokeStyle = '#1d1d1b';
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(corners[2].x, corners[2].y, HANDLE / viewScale, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.lineWidth = 2 / viewScale;
            ctx.stroke();
            ctx.restore();
        });
        return () => cancelAnimationFrame(frame);
    }, [layers, placement, look, patch, view, viewScale, background]);

    // The wheel resizes the subject; a passive listener could not stop the page from scrolling.
    const resizeTo = (current: Placement, scale: number) =>
        onChange(resize(current, layers.subject, background, clamp(scale, SCALE_RANGE)));
    const latest = useRef({ placement, resizeTo });
    useEffect(() => {
        latest.current = { placement, resizeTo };
    });
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const { placement: current, resizeTo: apply } = latest.current;
            apply(current, current.scale * Math.exp(-event.deltaY * 0.0015));
        };
        canvas.addEventListener('wheel', onWheel, { passive: false });
        return () => canvas.removeEventListener('wheel', onWheel);
    }, []);

    const toBackground = (event: PointerEvent<HTMLCanvasElement>): Point => {
        const rect = event.currentTarget.getBoundingClientRect();
        return { x: (event.clientX - rect.left) / viewScale, y: (event.clientY - rect.top) / viewScale };
    };

    const moveTo = (x: number, y: number) =>
        onChange({ ...placement, x: clamp(x, [0, background.width]), y: clamp(y, [0, background.height]) });

    const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        if (event.button !== 0) return;
        const point = toBackground(event);
        const size = drawnSize(layers.subject, background, placement.scale);
        const hit = hitTest(point, placement, size, HANDLE_HIT / viewScale);
        if (hit === 'handle') {
            // The foot stays put while resizing, so the handle's distance from it sets the size.
            const foot = footOf(placement, size);
            dragRef.current = {
                mode: 'scale',
                foot,
                startDistance: Math.max(1, Math.hypot(point.x - foot.x, point.y - foot.y)),
                startScale: placement.scale,
            };
        } else {
            // A tap outside the subject moves it there, so it can be placed without dragging.
            if (!hit) moveTo(point.x, point.y);
            const center = hit ? placement : point;
            dragRef.current = { mode: 'move', offset: { x: point.x - center.x, y: point.y - center.y } };
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
    };

    const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        const drag = dragRef.current;
        if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const point = toBackground(event);
        if (drag.mode === 'move') {
            moveTo(point.x - drag.offset.x, point.y - drag.offset.y);
        } else {
            const distance = Math.hypot(point.x - drag.foot.x, point.y - drag.foot.y);
            resizeTo(placement, (drag.startScale * distance) / drag.startDistance);
        }
    };

    const endDrag = () => {
        dragRef.current = null;
        setDragging(false);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
        const step = (event.shiftKey ? 0.05 : 0.01) * Math.max(background.width, background.height);
        const moves: Record<string, [number, number, string]> = {
            ArrowLeft: [-step, 0, 'Moved left'],
            ArrowRight: [step, 0, 'Moved right'],
            ArrowUp: [0, -step, 'Moved up'],
            ArrowDown: [0, step, 'Moved down'],
        };
        const move = moves[event.key];
        if (move) {
            event.preventDefault();
            moveTo(placement.x + move[0], placement.y + move[1]);
            setAnnouncement(move[2]);
            return;
        }
        const grow = { '+': 1.05, '=': 1.05, '-': 1 / 1.05 }[event.key];
        if (grow) {
            event.preventDefault();
            resizeTo(placement, placement.scale * grow);
            setAnnouncement(grow > 1 ? 'Larger' : 'Smaller');
        }
    };

    return (
        <div ref={boxRef} className="flex w-full justify-center">
            <canvas
                ref={canvasRef}
                tabIndex={0}
                role="application"
                aria-label="Preview. Drag the subject to move it, drag its corner to resize. With the keyboard: arrow keys move it, plus and minus resize it."
                style={{ width: view.width, height: view.height }}
                className={cn(
                    'touch-none select-none rounded-lg bg-washi-deep shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                    dragging ? 'cursor-grabbing' : 'cursor-grab',
                )}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onLostPointerCapture={endDrag}
                onKeyDown={onKeyDown}
            />
            <div className="sr-only" aria-live="polite">
                {announcement}
            </div>
        </div>
    );
}
