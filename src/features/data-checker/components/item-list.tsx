'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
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
            return <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0"  weight="duotone"/>;
        case 'invalid':
            return <XCircle className="w-4 h-4 text-red-500 shrink-0"  weight="duotone"/>;
        default:
            return <CircleDashed className="w-4 h-4 text-gray-300 shrink-0"  weight="duotone"/>;
    }
}

export function ItemList({ rows, currentIndex, onGoToIndex, onSetRowStatus }: ItemListProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<RowStatus | 'all'>('all');
    const listRef = useRef<HTMLDivElement>(null);

    const filteredRows = useMemo(() => {
        const query = searchQuery.toLowerCase();
        return rows.map((row, index) => ({ ...row, originalIndex: index }))
            .filter(row => {
                const matchesSearch = `${row.value} ${row.comment}`.toLowerCase().includes(query);
                const matchesStatus = statusFilter === 'all' || row.status === statusFilter;
                return matchesSearch && matchesStatus;
            });
    }, [rows, searchQuery, statusFilter]);

    // Only a window of rows is rendered so that large files stay responsive.
    const currentPosition = Math.max(0, filteredRows.findIndex(row => row.originalIndex === currentIndex));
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
                    <MagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"  weight="duotone"/>
                    <input
                        type="text"
                        placeholder="Search items..."
                        aria-label="Search items"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-100 outline-none transition-all"
                    />
                </div>
                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
                    {(['all', 'unchecked', 'valid', 'invalid'] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => setStatusFilter(s)}
                            aria-pressed={statusFilter === s}
                            className={cn(
                                "whitespace-nowrap px-2 py-1 text-[10px] font-medium rounded-md border transition-all",
                                statusFilter === s
                                    ? "bg-primary-50 text-primary-700 border-primary-200"
                                    : "bg-white text-gray-500 border-gray-100 hover:bg-gray-50"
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
                                    "w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all duration-200 border relative",
                                    row.originalIndex === currentIndex
                                        ? "bg-primary-50 border-primary-200 shadow-sm ring-1 ring-primary-100"
                                        : "bg-white/50 border-transparent hover:border-gray-200 hover:bg-white",
                                    row.status === 'valid' && row.originalIndex !== currentIndex && "bg-emerald-50/20 border-emerald-100/50",
                                    row.status === 'invalid' && row.originalIndex !== currentIndex && "bg-red-50/20 border-red-100/50",
                                )}
                            >
                                {/* Active Indicator */}
                                {row.originalIndex === currentIndex && (
                                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-500 rounded-r-full" />
                                )}

                                <span className="flex items-center justify-center w-6 h-6 rounded-full group-hover:bg-white/80 transition-all shrink-0">
                                    <StatusDot status={row.status} />
                                    <span className="sr-only">{row.status}</span>
                                </span>

                                <span className="text-[10px] font-mono text-gray-400 min-w-4.5 tabular-nums">{row.originalIndex + 1}</span>
                                <span className={cn(
                                    "text-sm truncate flex-1",
                                    row.originalIndex === currentIndex ? "font-bold text-gray-900" : "text-gray-600",
                                )}>
                                    {row.value}
                                </span>

                                {/* Time indicator subtle dot */}
                                {(row.timeSpentMs || 0) > 15000 && (
                                    <span title="Took a long time" className="flex items-center shrink-0">
                                        <Clock className="w-3 h-3 text-red-300"  weight="duotone"/>
                                    </span>
                                )}

                                {row.comment && (
                                    <span title={row.comment} className="text-[9px] px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full font-bold shrink-0 shadow-sm border border-red-200">
                                        !
                                    </span>
                                )}
                            </button>

                            {/* Hover Quick Actions */}
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto flex items-center gap-1 bg-white/90 backdrop-blur-sm px-1 py-1 rounded-md shadow-sm border border-gray-100 transition-all">
                                <button
                                    onClick={() => onSetRowStatus(row.id, 'valid')}
                                    className="p-1 text-emerald-500 hover:bg-emerald-50 rounded"
                                    title="Mark Valid"
                                    aria-label={`Mark item ${row.originalIndex + 1} valid`}
                                >
                                    <CheckCircle className="w-4 h-4"  weight="duotone"/>
                                </button>
                                <button
                                    onClick={() => onSetRowStatus(row.id, 'invalid', 'Quick Reject')}
                                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                                    title="Mark Invalid"
                                    aria-label={`Mark item ${row.originalIndex + 1} invalid`}
                                >
                                    <XCircle className="w-4 h-4"  weight="duotone"/>
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="py-8 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                        <p className="text-xs text-gray-400">No items found</p>
                    </div>
                )}
            </div>
            {filteredRows.length > WINDOW_SIZE && (
                <p className="text-[11px] text-gray-500">
                    Showing {windowStart + 1} to {windowStart + visibleRows.length} of {filteredRows.length}. Search to narrow the list.
                </p>
            )}
        </div>
    );
}
