'use client';

import { useRef } from 'react';
import type { Point, Quad } from '../lib/geometry';
import type { ScanPage } from '../lib/scan';

const NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
const ARROWS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

/** The photo with a handle on each corner of the page, moved by pointer or arrow keys. */
export function CornerEditor({ page, onChange }: { page: ScanPage; onChange: (corners: Quad) => void }) {
    const box = useRef<HTMLDivElement>(null);

    const move = (index: number, to: Point) => {
        const corners = [...page.corners] as Quad;
        corners[index] = {
            x: Math.min(Math.max(to.x, 0), page.width),
            y: Math.min(Math.max(to.y, 0), page.height),
        };
        onChange(corners);
    };

    return (
        <div ref={box} className="relative mx-auto w-fit touch-none select-none">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL */}
            <img src={page.url} alt="Photo of the page" className="block max-h-[70vh] max-w-full" draggable={false} />
            <svg
                className="text-primary pointer-events-none absolute inset-0 size-full"
                viewBox={`0 0 ${page.width} ${page.height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                <polygon
                    points={page.corners.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="currentColor"
                    fillOpacity="0.12"
                    stroke="currentColor"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            {page.corners.map((corner, i) => (
                <button
                    key={NAMES[i]}
                    type="button"
                    aria-label={`${NAMES[i]} corner. Arrow keys move it.`}
                    className="border-primary absolute size-11 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-2 bg-white/30"
                    style={{ left: `${(corner.x / page.width) * 100}%`, top: `${(corner.y / page.height) * 100}%` }}
                    onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                    onPointerMove={(event) => {
                        const bounds = box.current?.getBoundingClientRect();
                        if (!bounds || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                        move(i, {
                            x: ((event.clientX - bounds.left) / bounds.width) * page.width,
                            y: ((event.clientY - bounds.top) / bounds.height) * page.height,
                        });
                    }}
                    onKeyDown={(event) => {
                        const arrow = ARROWS[event.key];
                        if (!arrow) return;
                        event.preventDefault();
                        const step = (event.shiftKey ? 0.02 : 0.004) * Math.max(page.width, page.height);
                        move(i, { x: corner.x + arrow[0] * step, y: corner.y + arrow[1] * step });
                    }}
                />
            ))}
        </div>
    );
}
