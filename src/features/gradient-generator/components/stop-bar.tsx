'use client';

import type { PointerEvent } from 'react';

interface StopBarProps {
    stops: { id: string; color: string; position: number }[];
    /** CSS stop list in position order, e.g. `#000 0%, #fff 100%`. */
    stopList: string;
    onMove: (id: string, position: number) => void;
    onAdd: (position: number) => void;
}

function positionAt(clientX: number, track: HTMLElement): number {
    const { left, width } = track.getBoundingClientRect();
    return Math.round(Math.min(100, Math.max(0, ((clientX - left) / width) * 100)));
}

/**
 * Pointer shortcut for the stop list: drag a handle to move it, click the track to add one.
 * Hidden from assistive tech because the list below has a labelled slider for every stop.
 */
export function StopBar({ stops, stopList, onMove, onAdd }: StopBarProps) {
    const drag = (id: string) => (e: PointerEvent<HTMLDivElement>) => {
        const track = e.currentTarget.parentElement;
        if (track && e.currentTarget.hasPointerCapture(e.pointerId)) {
            onMove(id, positionAt(e.clientX, track));
        }
    };

    return (
        <div className="px-2.5" aria-hidden="true">
            <div
                className="relative h-8 rounded-md border border-gray-200 cursor-copy"
                style={{ background: `linear-gradient(90deg, ${stopList})` }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) onAdd(positionAt(e.clientX, e.currentTarget));
                }}
            >
                {stops.map((stop) => (
                    <div
                        key={stop.id}
                        className="absolute -top-1 -bottom-1 w-4 -translate-x-1/2 touch-none cursor-ew-resize rounded border-2 border-white ring-1 ring-gray-900/40 shadow"
                        style={{ left: `${stop.position}%`, backgroundColor: stop.color }}
                        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                        onPointerMove={drag(stop.id)}
                    />
                ))}
            </div>
        </div>
    );
}
