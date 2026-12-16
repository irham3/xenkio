'use client';

import { useMemo } from 'react';
import { computePeaks } from '@/features/audio-editor/lib/peaks';
import { formatClock } from '../lib/clock';
import type { Range } from '../lib/cuts';

const COLUMNS = 800;

interface WaveformProps {
    channels: Float32Array[];
    duration: number;
    cuts: Range[];
    kept: ReadonlySet<number>;
    onToggle: (index: number) => void;
}

/** The sound with every cut marked over it; pressing a mark keeps that stretch instead. */
export function Waveform({ channels, duration, cuts, kept, onToggle }: WaveformProps) {
    const outline = useMemo(() => {
        const peaks = computePeaks(channels, Math.ceil((channels[0]?.length ?? 0) / COLUMNS));
        let path = '';
        for (let column = 0; column < peaks.length / 2; column++) {
            const top = 50 - peaks[column * 2 + 1] * 48;
            const bottom = 50 - peaks[column * 2] * 48;
            path += `M${column + 0.5} ${top.toFixed(1)}V${Math.max(bottom, top + 0.5).toFixed(1)}`;
        }
        return path;
    }, [channels]);

    return (
        <div className="relative h-28 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
            <svg
                viewBox={`0 0 ${COLUMNS} 100`}
                preserveAspectRatio="none"
                className="h-full w-full text-brand"
                aria-hidden="true"
            >
                <path d={outline} stroke="currentColor" strokeWidth="1" />
            </svg>
            {cuts.map((cut, index) => (
                <button
                    key={cut.start}
                    type="button"
                    aria-pressed={!kept.has(index)}
                    aria-label={`Cut from ${formatClock(cut.start)} to ${formatClock(cut.end)}`}
                    title={kept.has(index) ? 'Kept. Press to cut.' : 'Cut. Press to keep.'}
                    onClick={() => onToggle(index)}
                    className={
                        kept.has(index)
                            ? 'absolute inset-y-0 border-x border-dashed border-gray-500'
                            : 'absolute inset-y-0 border-x border-error-500 bg-error-500/30'
                    }
                    style={{
                        left: `${(cut.start / duration) * 100}%`,
                        width: `${((cut.end - cut.start) / duration) * 100}%`,
                    }}
                />
            ))}
        </div>
    );
}
