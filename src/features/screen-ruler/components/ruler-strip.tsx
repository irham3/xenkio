'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { getRulerStep, buildMarks } from '../lib/measurement';

export function RulerStrip({
    orientation,
    size,
    zoom,
}: {
    orientation: 'horizontal' | 'vertical';
    size: number;
    zoom: number;
}) {
    const step = getRulerStep(zoom);
    const marks = useMemo(() => buildMarks(size, step), [size, step]);
    const minorStep = Math.max(4, (step / 5) * zoom);

    const backgroundImage =
        orientation === 'horizontal'
            ? 'linear-gradient(to right, rgba(113,113,122,0.28) 1px, transparent 1px)'
            : 'linear-gradient(to bottom, rgba(113,113,122,0.28) 1px, transparent 1px)';
    const backgroundSize =
        orientation === 'horizontal'
            ? `${minorStep}px 100%`
            : `100% ${minorStep}px`;

    return (
        <div
            className={cn(
                'relative bg-white text-xs font-medium text-gray-600 select-none',
                orientation === 'horizontal' ? 'h-7 border-b border-gray-200' : 'w-9 border-r border-gray-200',
            )}
            style={{
                width: orientation === 'horizontal' ? size * zoom : 36,
                height: orientation === 'vertical' ? size * zoom : 28,
                backgroundImage,
                backgroundSize,
            }}
        >
            {marks.map((mark) => {
                const offset = mark * zoom;
                return (
                    <div
                        key={mark}
                        className="absolute text-gray-600"
                        style={
                            orientation === 'horizontal'
                                ? { left: offset, top: 0, height: 28 }
                                : { top: offset, left: 0, width: 36 }
                        }
                    >
                        <span
                            className={cn(
                                'absolute bg-gray-400',
                                orientation === 'horizontal' ? 'left-0 top-0 h-3 w-px' : 'left-0 top-0 h-px w-3',
                            )}
                        />
                        <span
                            className="absolute whitespace-nowrap"
                            style={
                                orientation === 'horizontal'
                                    ? { left: 4, top: 13 }
                                    : { left: 13, top: 2, transform: 'rotate(90deg)', transformOrigin: 'left top' }
                            }
                        >
                            {mark}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
