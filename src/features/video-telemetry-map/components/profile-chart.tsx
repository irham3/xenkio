'use client';

import { useMemo } from 'react';
import { formatClock, type Sample } from '../lib/telemetry';

const SERIES = [
    { key: 'alt', label: 'Altitude', stroke: 'stroke-ink', swatch: 'bg-ink' },
    { key: 'speedKmh', label: 'Speed', stroke: 'stroke-brand', swatch: 'bg-brand' },
    { key: 'gForce', label: 'G-force', stroke: 'stroke-accent-600', swatch: 'bg-accent-600' },
] as const;

/** Altitude and speed over time. A range input on top makes it scrubbable by pointer and keyboard. */
export function ProfileChart({
    samples,
    time,
    onSeek,
}: {
    samples: Sample[];
    time: number;
    onSeek: (time: number) => void;
}) {
    const start = samples[0]?.time ?? 0;
    const end = samples[samples.length - 1]?.time ?? 0;
    const span = end - start;

    const lines = useMemo(() => {
        const has = (key: (typeof SERIES)[number]['key']) => samples.some((s) => s[key] !== undefined);
        // G-force only gets a line when there is no flight data to plot.
        const shown = SERIES.filter((s) => has(s.key) && (s.key !== 'gForce' || !(has('alt') || has('speedKmh'))));
        // Long recordings have far more samples than the chart has pixels.
        const stride = Math.max(1, Math.floor(samples.length / 1000));
        const thinned = samples.filter((_, index) => index % stride === 0);

        return shown.map((series) => {
            const points = thinned.flatMap((s) => {
                const value = s[series.key];
                return value === undefined ? [] : [{ time: s.time, value }];
            });
            const low = series.key === 'alt' ? points.reduce((m, p) => Math.min(m, p.value), Infinity) : 0;
            const high = points.reduce((m, p) => Math.max(m, p.value), low + 1);
            const d = points
                .map((p, index) => {
                    const x = ((p.time - start) / (span || 1)) * 1000;
                    const y = 96 - ((p.value - low) / (high - low)) * 92;
                    return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join('');
            return { ...series, d };
        });
    }, [samples, start, span]);

    if (lines.length === 0 || span <= 0) return null;
    const playhead = Math.max(0, Math.min(100, ((time - start) / span) * 100));

    return (
        <figure className="space-y-2 rounded-2xl border border-gray-200 bg-surface p-4">
            <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
                <span className="flex flex-wrap gap-4">
                    {lines.map((line) => (
                        <span key={line.key} className="flex items-center gap-1.5">
                            <span className={`h-0.5 w-4 ${line.swatch}`} aria-hidden="true" />
                            {line.label}
                        </span>
                    ))}
                </span>
                <span className="font-mono">
                    {formatClock(time)} / {formatClock(end)}
                </span>
            </figcaption>
            <div className="relative h-24 rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-primary-500">
                <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
                    {lines.map((line) => (
                        <path
                            key={line.key}
                            d={line.d}
                            fill="none"
                            strokeWidth="1.75"
                            vectorEffect="non-scaling-stroke"
                            className={line.stroke}
                        />
                    ))}
                </svg>
                <span
                    aria-hidden="true"
                    className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent-600"
                    style={{ left: `${playhead}%` }}
                />
                <input
                    type="range"
                    aria-label="Position in the recording"
                    aria-valuetext={formatClock(time)}
                    min={start}
                    max={end}
                    step={0.1}
                    value={time}
                    onChange={(event) => onSeek(Number(event.target.value))}
                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                />
            </div>
        </figure>
    );
}
