'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** Parts that come back are blue, parts that go away are orange, in the list and on the picture. */
export const MARK_COLOURS = { restore: [2, 132, 199], erase: [234, 88, 12] } as const;

interface MarkLayerProps {
    width: number;
    height: number;
    marks: { mask: Uint8Array; kind: keyof typeof MARK_COLOURS }[];
    className?: string;
}

/** Stripes over a part of the picture, drawn on top and never part of the saved image. */
export function MarkLayer({ width, height, marks, className }: MarkLayerProps) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const context = ref.current?.getContext('2d');
        if (!context) return;
        const pixels = context.createImageData(width, height);
        const stripe = Math.max(4, Math.round(Math.max(width, height) / 90));
        for (const { mask, kind } of marks) {
            const [r, g, b] = MARK_COLOURS[kind];
            mask.forEach((value, i) => {
                if (value === 0) return;
                const isStripe = ((i % width) + Math.floor(i / width)) % (stripe * 2) < stripe;
                pixels.data.set([r, g, b, Math.round(value * (isStripe ? 0.75 : 0.45))], i * 4);
            });
        }
        context.putImageData(pixels, 0, 0);
    }, [width, height, marks]);

    return (
        <canvas
            ref={ref}
            width={width}
            height={height}
            aria-hidden
            className={cn('pointer-events-none absolute inset-0 size-full', className)}
        />
    );
}
