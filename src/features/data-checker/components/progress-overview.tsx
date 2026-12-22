'use client';

import type { DataCheckerStats } from '../types';

const formatDuration = (ms: number) => {
    if (ms < 0) return '0s';
    const totalSecs = Math.floor(ms / 1000);
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
};

interface ProgressOverviewProps {
    stats: DataCheckerStats;
}

export function ProgressOverview({ stats }: ProgressOverviewProps) {
    if (stats.total === 0) return null;

    const figures = [
        { label: 'Checked', value: `${stats.progress}%` },
        { label: 'Valid', value: stats.valid, ink: 'text-success-700' },
        { label: 'Invalid', value: stats.invalid, ink: 'text-error-600' },
        { label: 'Unchecked', value: stats.unchecked },
        { label: 'Total time', value: formatDuration(stats.totalTimeMs) },
        {
            label: 'Est. remaining',
            value: stats.unchecked === 0 ? 'Done' : formatDuration(stats.estimatedTimeRemainingMs),
        },
    ];

    return (
        <dl className="flex flex-wrap gap-x-7 gap-y-2">
            {figures.map((figure) => (
                <div key={figure.label}>
                    <dt className="text-[0.9375rem] text-gray-600">{figure.label}</dt>
                    <dd className={`text-xl font-semibold tabular-nums ${figure.ink ?? 'text-ink'}`}>{figure.value}</dd>
                </div>
            ))}
        </dl>
    );
}
