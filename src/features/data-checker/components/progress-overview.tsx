'use client';

import { cn } from '@/lib/utils';
import type { DataCheckerStats } from '../types';
import { CheckCircle, XCircle, CircleDashed, Clock, Timer } from '@phosphor-icons/react/dist/ssr';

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

    return (
        <div className="space-y-3">
            {/* Progress Bar */}
            <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full flex ease-out">
                        <div
                            className="bg-success-600 transition-[width] duration-500 ease-out"
                            style={{ width: `${stats.total > 0 ? (stats.valid / stats.total) * 100 : 0}%` }}
                        />
                        <div
                            className="bg-error-500 transition-[width] duration-500 ease-out"
                            style={{ width: `${stats.total > 0 ? (stats.invalid / stats.total) * 100 : 0}%` }}
                        />
                    </div>
                </div>
                <span className="text-sm font-semibold text-gray-700 tabular-nums min-w-12 text-right">
                    {stats.progress}%
                </span>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <div
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border transition',
                        stats.valid > 0
                            ? 'bg-success-50/80 border-success-500/30 text-success-700'
                            : 'bg-gray-50 border-gray-100 text-gray-400',
                    )}
                >
                    <CheckCircle className="w-4 h-4 shrink-0" weight="duotone" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium opacity-70">Valid</p>
                        <p className="text-lg font-semibold tabular-nums leading-tight">{stats.valid}</p>
                    </div>
                </div>
                <div
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border transition',
                        stats.invalid > 0
                            ? 'bg-error-50/80 border-error-500/30 text-error-600'
                            : 'bg-gray-50 border-gray-100 text-gray-400',
                    )}
                >
                    <XCircle className="w-4 h-4 shrink-0" weight="duotone" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium opacity-70">Invalid</p>
                        <p className="text-lg font-semibold tabular-nums leading-tight">{stats.invalid}</p>
                    </div>
                </div>
                <div
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border transition',
                        stats.unchecked > 0
                            ? 'bg-amber-50/80 border-amber-200/60 text-amber-600'
                            : 'bg-gray-50 border-gray-100 text-gray-400',
                    )}
                >
                    <CircleDashed className="w-4 h-4 shrink-0" weight="duotone" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium opacity-70">Unchecked</p>
                        <p className="text-lg font-semibold tabular-nums leading-tight">{stats.unchecked}</p>
                    </div>
                </div>
                <div
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border transition',
                        stats.totalTimeMs > 0
                            ? 'bg-primary-50/80 border-primary-200/60 text-primary-700'
                            : 'bg-gray-50 border-gray-100 text-gray-400',
                    )}
                >
                    <Clock className="w-4 h-4 shrink-0" weight="duotone" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium opacity-70">Total time</p>
                        <p className="text-sm font-semibold truncate leading-tight">
                            {formatDuration(stats.totalTimeMs)}
                        </p>
                    </div>
                </div>
                <div
                    className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl border transition',
                        stats.unchecked > 0 && stats.estimatedTimeRemainingMs > 0
                            ? 'bg-primary-50/80 border-primary-200/60 text-primary-700'
                            : 'bg-gray-50 border-gray-100 text-gray-400',
                    )}
                >
                    <Timer className="w-4 h-4 shrink-0" weight="duotone" />
                    <div className="min-w-0">
                        <p className="text-xs font-medium opacity-70">Est. remaining</p>
                        <p className="text-sm font-semibold truncate leading-tight">
                            {stats.unchecked === 0 ? 'Done' : formatDuration(stats.estimatedTimeRemainingMs)}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
