import { useRef, useState, type PointerEvent } from 'react';
import type { PageInfo } from '@/features/sign-pdf/placement';

/** Points closer than this (in page points) to the last one are skipped, so strokes stay light. */
const MIN_STEP = 1.5;

interface DrawLayerProps {
    page: PageInfo;
    color: string;
    /** Pen width in points. */
    width: number;
    onStroke: (stroke: [number, number][]) => void;
}

/** A transparent sheet over the page that turns a drag into a stroke. */
export function DrawLayer({ page, color, width, onStroke }: DrawLayerProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [stroke, setStroke] = useState<[number, number][] | null>(null);

    const point = (e: PointerEvent): [number, number] => {
        const rect = ref.current!.getBoundingClientRect();
        return [
            ((e.clientX - rect.left) / rect.width) * page.width,
            ((e.clientY - rect.top) / rect.height) * page.height,
        ];
    };

    const down = (e: PointerEvent) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setStroke([point(e)]);
    };

    const move = (e: PointerEvent) => {
        if (!stroke) return;
        const next = point(e);
        const last = stroke[stroke.length - 1];
        if (Math.hypot(next[0] - last[0], next[1] - last[1]) >= MIN_STEP) setStroke([...stroke, next]);
    };

    const end = () => {
        if (stroke) onStroke(stroke);
        setStroke(null);
    };

    return (
        <div
            ref={ref}
            className="absolute inset-0 z-[60] cursor-crosshair touch-none"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={() => setStroke(null)}
        >
            {stroke && (
                <svg viewBox={`0 0 ${page.width} ${page.height}`} className="pointer-events-none h-full w-full">
                    <polyline
                        points={(stroke.length === 1 ? [stroke[0], stroke[0]] : stroke)
                            .map((p) => p.join(','))
                            .join(' ')}
                        fill="none"
                        stroke={color}
                        strokeWidth={width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            )}
        </div>
    );
}
