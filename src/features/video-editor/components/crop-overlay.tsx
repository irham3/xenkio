'use client';

import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { moveCrop, resizeCrop, snapEven, type CropRect, type Handle, type Size } from '../lib/crop';

interface CropOverlayProps {
    crop: CropRect;
    /** Frame size in video pixels. */
    frame: Size;
    /** Displayed size of the frame in CSS pixels. */
    display: Size;
    ratio: number | null;
    onChange: (crop: CropRect) => void;
}

// Hit areas sit inside the box, so they stay whole when the crop touches the frame edge
const HANDLES: { id: Handle; className: string; cursor: string }[] = [
    { id: 'nw', className: 'left-0 top-0 items-start justify-items-start', cursor: 'cursor-nwse-resize' },
    { id: 'ne', className: 'right-0 top-0 items-start justify-items-end', cursor: 'cursor-nesw-resize' },
    { id: 'sw', className: 'bottom-0 left-0 items-end justify-items-start', cursor: 'cursor-nesw-resize' },
    { id: 'se', className: 'bottom-0 right-0 items-end justify-items-end', cursor: 'cursor-nwse-resize' },
    {
        id: 'n',
        className: 'left-1/2 top-0 -translate-x-1/2 items-start justify-items-center',
        cursor: 'cursor-ns-resize',
    },
    {
        id: 's',
        className: 'bottom-0 left-1/2 -translate-x-1/2 items-end justify-items-center',
        cursor: 'cursor-ns-resize',
    },
    {
        id: 'w',
        className: 'left-0 top-1/2 -translate-y-1/2 items-center justify-items-start',
        cursor: 'cursor-ew-resize',
    },
    {
        id: 'e',
        className: 'right-0 top-1/2 -translate-y-1/2 items-center justify-items-end',
        cursor: 'cursor-ew-resize',
    },
];

/** Crop box drawn over the preview: drag to move or resize, arrow keys to move, Alt + arrow keys to resize. */
export function CropOverlay({ crop, frame, display, ratio, onChange }: CropOverlayProps) {
    const scale = display.width / frame.width;
    const drag = useRef<{ x: number; y: number; start: CropRect; handle: Handle | null } | null>(null);

    const begin = (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        const handle = (event.currentTarget.dataset.handle as Handle | undefined) ?? null;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, start: crop, handle };
    };

    const move = (event: PointerEvent<HTMLElement>) => {
        const active = drag.current;
        if (!active || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const dx = (event.clientX - active.x) / scale;
        const dy = (event.clientY - active.y) / scale;
        const next = active.handle
            ? resizeCrop(active.start, active.handle, dx, dy, ratio, frame)
            : moveCrop(active.start, dx, dy, frame);
        onChange(snapEven(next, frame));
    };

    const end = () => {
        drag.current = null;
    };

    const nudge = (event: KeyboardEvent<HTMLElement>) => {
        const step = (event.shiftKey ? 0.1 : 0.01) * Math.max(frame.width, frame.height);
        const moves: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
        };
        const delta = moves[event.key];
        if (!delta) return;
        event.preventDefault();
        event.stopPropagation();
        const [dx, dy] = delta;
        // Alt resizes from the right or bottom edge; the aspect lock still applies
        const next = event.altKey
            ? resizeCrop(crop, dx === 0 ? 's' : 'e', dx, dy, ratio, frame)
            : moveCrop(crop, dx, dy, frame);
        onChange(snapEven(next, frame));
    };

    return (
        <div className="absolute inset-0">
            <div
                role="group"
                tabIndex={0}
                aria-label={`Crop area, ${crop.width} by ${crop.height} pixels. Arrow keys move it, Alt and the arrow keys resize it.`}
                onPointerDown={begin}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                onKeyDown={nudge}
                className="absolute cursor-move touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-[-5px] focus-visible:outline-primary"
                style={{
                    left: crop.left * scale,
                    top: crop.top * scale,
                    width: crop.width * scale,
                    height: crop.height * scale,
                    // Everything outside the crop is dimmed
                    boxShadow: '0 0 0 9999px rgb(0 0 0 / 0.55)',
                }}
            >
                <div className="pointer-events-none absolute inset-0 border-2 border-white" />
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, i) => (
                        <span key={i} className="border border-dashed border-white/30" />
                    ))}
                </div>
                {HANDLES.map((handle) => (
                    <span
                        key={handle.id}
                        aria-hidden="true"
                        data-handle={handle.id}
                        onPointerDown={begin}
                        onPointerMove={move}
                        onPointerUp={end}
                        onPointerCancel={end}
                        className={cn('absolute grid size-11 touch-none', handle.className, handle.cursor)}
                    >
                        <span
                            className={cn(
                                'bg-white outline outline-1 outline-black/40',
                                handle.id.length === 2 ? 'size-3.5 rounded-sm' : 'h-1.5 w-5 rounded-full',
                                (handle.id === 'w' || handle.id === 'e') && 'h-5 w-1.5',
                            )}
                        />
                    </span>
                ))}
            </div>
        </div>
    );
}
