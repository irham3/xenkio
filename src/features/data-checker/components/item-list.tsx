'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import type { DataRow, RowStatus } from '../types';
import { CheckCircle, XCircle, CircleDashed, MagnifyingGlass, Clock } from '@phosphor-icons/react/dist/ssr';

interface ItemListProps {
    rows: DataRow[];
    currentIndex: number;
    onGoToIndex: (index: number) => void;
    onSetRowStatus: (rowId: string, status: RowStatus, comment?: string) => void;
}

const WINDOW_SIZE = 200;

function StatusDot({ status }: { status: RowStatus }) {
    switch (status) {
        case 'valid':
            return <CheckCircle className="w-4 h-4 text-success-600 shrink-0" weight="duotone" />;
        case 'invalid':
            return <XCircle className="w-4 h-4 text-error-600 shrink-0" weight="duotone" />;
        default:
            return <CircleDashed className="w-4 h-4 text-gray-300 shrink-0" weight="duotone" />;
    }
}

export function ItemList({ rows, currentIndex, onGoToIndex, onSetRowStatus }: ItemListProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<RowStatus | 'all'>('all');
    const listRef = useRef<HTMLDivElement>(null);

    const filteredRows = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return rows
            .map((row, index) => ({ ...row, originalIndex: index }))
            .filter((row) => {
                const matchesSearch = `${row.value} ${row.comment}`.toLowerCase().includes(query);
                const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
                return matchesSearch && matchesStatus;
            });
    }, [rows, searchQuery, statusFilter]);

    // Only a window of rows is rendered so that large files stay responsive.
    const currentPosition = Math.max(
        0,
        filteredRows.findIndex((row) => row.originalIndex === currentIndex),
    );
    const windowStart = Math.max(0, Math.min(currentPosition - WINDOW_SIZE / 2, filteredRows.length - WINDOW_SIZE));
    const visibleRows = filteredRows.slice(windowStart, windowStart + WINDOW_SIZE);

    // Auto-scroll current item into view
    useEffect(() => {
        listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [currentIndex, statusFilter, searchQuery]);

    if (rows.length === 0) return null;

    return (
        <div className="flex flex-col h-full space-y-3">
            {/* Search and Filter */}
            <div className="space-y-2">
                <div className="relative">
                    <MagnifyingGlass
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
                        weight="duotone"
                    />
                    <input
                        type="text"
                        placeholder="Search items..."
                        aria-label="Search items"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="field pl-8 text-sm"
                    />
                </div>
                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
                    {(['all', 'unchecked', 'valid', 'invalid'] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => setStatusFilter(s)}
                            aria-pressed={statusFilter === s}
                            className={cn(
                                'min-h-11 whitespace-nowrap px-3 text-xs font-medium rounded-full border transition-colors',
                                statusFilter === s
                                    ? 'bg-solid text-white border-ink'
                                    : 'bg-surface text-gray-600 border-gray-300 hover:bg-washi-deep',
                            )}
                        >
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            <div ref={listRef} className="space-y-1 max-h-100 overflow-y-auto scrollbar-themed pr-1 scroll-smooth">
                {filteredRows.length > 0 ? (
                    visibleRows.map((row) => (
                        <div key={row.id} className="group relative">
                            <button
                                onClick={() => onGoToIndex(row.originalIndex)}
                                aria-current={row.originalIndex === currentIndex}
                                className={cn(
                                    'w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition duration-200 border relative',
                                    row.originalIndex === currentIndex
                                        ? 'bg-primary-50 border-primary-200 shadow-sm ring-1 ring-primary-100'
                                        : 'bg-surface/50 border-transparent hover:border-gray-200 hover:bg-surface',
                                    row.status === 'valid' &&
                                        row.originalIndex !== currentIndex &&
                                        'bg-success-50/20 border-success-100/50',
                                    row.status === 'invalid' &&
                                        row.originalIndex !== currentIndex &&
                                        'bg-error-50/20 border-error-50/50',
                                )}
                            >
                                {/* Active Indicator */}
                                {row.originalIndex === currentIndex && (
                                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-500 rounded-r-full" />
                                )}

                                <span className="flex items-center justify-center w-6 h-6 rounded-full group-hover:bg-surface/80 transition shrink-0">
                                    <StatusDot status={row.status} />
                                    <span className="sr-only">{row.status}</span>
                                </span>

                                <span className="text-xs font-mono text-gray-400 min-w-4.5 tabular-nums">
                                    {row.originalIndex + 1}
                                </span>
                                <span
                                    className={cn(
                                        'text-sm truncate flex-1',
                                        row.originalIndex === currentIndex ? 'font-semibold text-ink' : 'text-gray-600',
                                    )}
                                >
                                    {row.value}
                                </span>

                                {/* Time indicator subtle dot */}
                                {(row.timeSpentMs || 0) > 15000 && (
                                    <span title="Took a long time" className="flex items-center shrink-0">
                                        <Clock className="w-3 h-3 text-error-600/50" weight="duotone" />
                                    </span>
                                )}

                                {row.comment && (
                                    <span
                                        title={row.comment}
                                        className="text-xs px-1.5 py-0.5 bg-error-50 text-error-600 rounded-full font-semibold shrink-0 shadow-sm border border-error-500/30"
                                    >
                                        !
                                    </span>
                                )}
                            </button>

                            {/* Hover Quick Actions */}
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto flex items-center gap-1 bg-surface/90 px-1 py-1 rounded-xl shadow-sm border border-gray-100 transition">
                                <button
                                    onClick={() => onSetRowStatus(row.id, 'valid')}
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-success-700 hover:bg-success-50"
                                    title="Mark valid"
                                    aria-label={`Mark item ${row.originalIndex + 1} valid`}
                                >
                                    <CheckCircle className="w-4 h-4" weight="duotone" />
                                </button>
                                <button
                                    onClick={() => onSetRowStatus(row.id, 'invalid', 'Quick Reject')}
                                    className="flex h-9 w-9 items-center justify-center rounded-full text-error-600 hover:bg-error-50"
                                    title="Mark invalid"
                                    aria-label={`Mark item ${row.originalIndex + 1} invalid`}
                                >
                                    <XCircle className="w-4 h-4" weight="duotone" />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <EmptyState>No items found</EmptyState>
                )}
            </div>
            {filteredRows.length > WINDOW_SIZE && (
                <p className="text-xs text-gray-500">
                    Showing {windowStart + 1} to {windowStart + visibleRows.length} of {filteredRows.length}, search to
                    narrow
                </p>
            )}
        </div>
    );
}
