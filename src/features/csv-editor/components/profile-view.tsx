'use client';

import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/shared';
import { Button } from '@/components/ui/button';
import type { Engine } from '../lib/engine';
import { profileTable, type ColumnProfile, type TableInfo } from '../lib/studio';
import { plural } from '../lib/plural';

interface ProfileViewProps {
    engine: Engine;
    table: TableInfo;
    version: number;
    onCast: (column: string, type: string) => void;
}

const formatNumber = (value: number) =>
    Math.abs(value) < 0.01 && value !== 0
        ? value.toExponential(2)
        : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** Min and max arrive as text; numbers get the same format as the mean. */
const formatBound = (value: string | null) =>
    value !== null && value.trim() !== '' && Number.isFinite(Number(value)) ? formatNumber(Number(value)) : value;

function Histogram({ bins, label }: { bins: number[]; label: string }) {
    const peak = Math.max(...bins, 1);
    const width = 240;
    const height = 48;
    const bar = width / bins.length;
    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-12 w-full"
            role="img"
            aria-label={label}
            preserveAspectRatio="none"
        >
            <line x1={0} x2={width} y1={height - 0.5} y2={height - 0.5} stroke="var(--color-gray-200)" />
            {bins.map((count, index) => {
                const barHeight = count === 0 ? 0 : Math.max(1.5, (count / peak) * (height - 2));
                return (
                    <rect
                        key={index}
                        x={index * bar + 0.75}
                        y={height - barHeight}
                        width={bar - 1.5}
                        height={barHeight}
                        rx={1}
                        fill="var(--color-brand)"
                    />
                );
            })}
        </svg>
    );
}

function ProfileCard({ profile, onCast }: { profile: ColumnProfile; onCast: ProfileViewProps['onCast'] }) {
    const filled = profile.count - profile.nulls;
    const topPeak = Math.max(...profile.top.map((entry) => entry.count), 1);
    return (
        <article className="space-y-3 rounded-lg border border-gray-200 bg-surface p-4">
            <header className="flex items-baseline justify-between gap-3">
                <h3 className="min-w-0 truncate font-semibold text-ink">{profile.name}</h3>
                <span className="shrink-0 font-mono text-xs text-gray-600">{profile.type.toLowerCase()}</span>
            </header>
            <dl className="grid grid-cols-3 gap-2 text-sm">
                <div>
                    <dt className="text-gray-600">Filled</dt>
                    <dd className="font-mono tabular-nums text-ink">{filled.toLocaleString()}</dd>
                </div>
                <div>
                    <dt className="text-gray-600">Empty</dt>
                    <dd className="font-mono tabular-nums text-ink">{profile.nulls.toLocaleString()}</dd>
                </div>
                <div>
                    <dt className="text-gray-600">Distinct</dt>
                    <dd className="font-mono tabular-nums text-ink" title="Approximate">
                        ~{profile.distinct.toLocaleString()}
                    </dd>
                </div>
            </dl>
            {profile.histogram.length > 0 && (
                <div className="space-y-1">
                    <Histogram
                        bins={profile.histogram}
                        label={`Distribution of ${profile.name} from ${profile.min} to ${profile.max}`}
                    />
                    <div className="flex justify-between gap-2 font-mono text-xs text-gray-600">
                        <span className="truncate">{formatBound(profile.min)}</span>
                        {profile.mean !== null && <span>mean {formatNumber(profile.mean)}</span>}
                        <span className="truncate">{formatBound(profile.max)}</span>
                    </div>
                </div>
            )}
            {profile.histogram.length === 0 && profile.min !== null && (
                <p className="text-sm wrap-anywhere text-gray-600">
                    From <span className="font-mono text-ink">{profile.min}</span> to{' '}
                    <span className="font-mono text-ink">{profile.max}</span>
                </p>
            )}
            {topPeak === 1 && filled > 0 && <p className="text-sm text-gray-600">Every value is unique.</p>}
            {topPeak > 1 && (
                <ol className="space-y-1 text-sm" aria-label={`Most common values in ${profile.name}`}>
                    {profile.top.map((entry, index) => (
                        <li key={index} className="grid grid-cols-[1fr_auto] items-center gap-x-3">
                            <span className="truncate text-ink">
                                {entry.value ?? <span className="text-gray-600">empty</span>}
                            </span>
                            <span className="font-mono text-xs tabular-nums text-gray-600">
                                {entry.count.toLocaleString()}
                            </span>
                            <span className="col-span-2 h-1 rounded-full bg-gray-100" aria-hidden="true">
                                <span
                                    className="block h-1 rounded-full bg-gray-500"
                                    style={{ width: `${(entry.count / topPeak) * 100}%` }}
                                />
                            </span>
                        </li>
                    ))}
                </ol>
            )}
            {profile.suggestion && (
                <div className="space-y-2 border-t border-dashed border-gray-200 pt-3 text-sm">
                    <p className="text-ink">
                        Read as text, but looks like{' '}
                        <span className="font-mono">{profile.suggestion.type.toLowerCase()}</span>.
                        {profile.suggestion.failed > 0 && (
                            <>
                                {' '}
                                <span className="font-mono tabular-nums">
                                    {profile.suggestion.failed.toLocaleString()}
                                </span>{' '}
                                values do not fit
                                {profile.suggestion.examples.length > 0 && (
                                    <> ({profile.suggestion.examples.map((example) => `“${example}”`).join(', ')})</>
                                )}{' '}
                                and would become empty.
                            </>
                        )}
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 sm:min-h-9"
                        onClick={() => onCast(profile.name, profile.suggestion!.type)}
                    >
                        Change to {profile.suggestion.type.toLowerCase()}
                    </Button>
                </div>
            )}
        </article>
    );
}

/** One card per column: how full it is, its range or most common values, and a type it could have. */
export function ProfileView({ engine, table, version, onCast }: ProfileViewProps) {
    const key = `${table.name}|${version}`;
    const [state, setState] = useState<{ key: string; profiles: ColumnProfile[]; error: string }>({
        key: '',
        profiles: [],
        error: '',
    });

    useEffect(() => {
        const controller = new AbortController();
        const current = `${table.name}|${version}`;
        profileTable(
            engine,
            table,
            (profiles) => setState({ key: current, profiles, error: '' }),
            controller.signal,
        ).catch((reason: unknown) => {
            if (controller.signal.aborted) return;
            setState({ key: current, profiles: [], error: reason instanceof Error ? reason.message : String(reason) });
        });
        return () => controller.abort();
    }, [engine, table, version]);
    const profiles = state.key === key ? state.profiles : [];
    const error = state.key === key ? state.error : '';

    if (error) return <EmptyState>The profile could not be built: {error}</EmptyState>;
    return (
        <div className="space-y-3">
            <p className="text-sm text-gray-600" aria-live="polite">
                {profiles.length < table.columns.length
                    ? `Profiling column ${profiles.length + 1} of ${table.columns.length}`
                    : `${table.columns.length} columns profiled over ${table.rows.toLocaleString()} ${plural(table.rows, 'row')}`}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {profiles.map((profile) => (
                    <ProfileCard key={profile.name} profile={profile} onCast={onCast} />
                ))}
            </div>
        </div>
    );
}
