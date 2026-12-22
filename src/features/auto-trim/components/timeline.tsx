'use client';

import { useMemo } from 'react';
import { formatClock } from '@/features/jump-cut/lib/clock';
import type { Range } from '@/features/jump-cut/lib/cuts';
import { WINDOW_SECONDS } from '../lib/signals';

const COLUMNS = 800;

interface TimelineProps {
    scores: number[];
    duration: number;
    segments: Range[];
    skipped: ReadonlySet<number>;
    onToggle: (index: number) => void;
}

/** How lively each moment is, with the chosen parts marked over it; pressing a mark leaves that part out. */
export function Timeline({ scores, duration, segments, skipped, onToggle }: TimelineProps) {
    const outline = useMemo(() => {
        const perColumn = scores.length / COLUMNS;
        let path = '';
        for (let column = 0; column < COLUMNS; column++) {
            const from = Math.floor(column * perColumn);
            const to = Math.max(from + 1, Math.floor((column + 1) * perColumn));
            const level = Math.max(...scores.slice(from, to), 0);
            path += `M${column + 0.5} 100V${(100 - level * 96).toFixed(1)}`;
        }
        return path;
    }, [scores]);

    return (
        <div className="theme-fixed relative h-28 overflow-hidden rounded-sm bg-[#2b2723] shadow-md">
            <svg
                viewBox={`0 0 ${COLUMNS} 100`}
                preserveAspectRatio="none"
                className="h-full w-full text-[#f3ead8]"
                aria-hidden="true"
            >
                <path d={outline} stroke="currentColor" strokeWidth="1" />
            </svg>
            {segments.map((segment, index) => (
                <button
                    key={segment.start}
                    type="button"
                    aria-pressed={!skipped.has(index)}
                    aria-label={`Part from ${formatClock(segment.start)} to ${formatClock(segment.end)}`}
                    title={skipped.has(index) ? 'Left out. Press to keep.' : 'Kept. Press to leave out.'}
                    onClick={() => onToggle(index)}
                    className={
                        skipped.has(index)
                            ? 'absolute inset-y-0 border-x border-dashed border-white/70'
                            : 'absolute inset-y-0 border-x-2 border-marker bg-marker/35'
                    }
                    style={{
                        left: `${(segment.start / duration) * 100}%`,
                        width: `${Math.max(((segment.end - segment.start) / duration) * 100, (WINDOW_SECONDS / duration) * 100)}%`,
                    }}
                />
            ))}
        </div>
    );
}
