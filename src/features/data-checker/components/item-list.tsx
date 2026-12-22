'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Choices } from '@/components/tools/spread';
import type { DataRow, RowStatus } from '../types';
import { CheckCircle, XCircle, CircleDashed, Clock } from '@phosphor-icons/react/dist/ssr';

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
            return <CheckCircle className="w-4 h-4 text-success-600 shrink-0" weight="bold" />;
        case 'invalid':
            return <XCircle className="w-4 h-4 text-error-600 shrink-0" weight="bold" />;
        default:
            return <CircleDashed className="w-4 h-4 text-gray-500 shrink-0" weight="bold" />;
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
        <div className="flex min-h-0 flex-col gap-2">
            <input
                type="search"
                placeholder="Search items..."
                aria-label="Search items"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="field w-full"
            />
            <Choices
                legend="Show"
                name="status-filter"
                value={statusFilter}
                options={(['all', 'unchecked', 'valid', 'invalid'] as const).map((value) => ({
                    value,
                    label: value.charAt(0).toUpperCase() + value.slice(1),
                }))}
                onChange={setStatusFilter}
            />

            <div ref={listRef} className="max-h-112 overflow-y-auto">
                {filteredRows.length > 0 ? (
                    visibleRows.map((row) => (
                        <div key={row.id} className="flex items-center border-b border-gray-200">
                            <button
                                type="button"
                                onClick={() => onGoToIndex(row.originalIndex)}
                                aria-current={row.originalIndex === currentIndex}
                                className={cn(
                                    'flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 text-left hover:bg-washi-deep',
                                    row.originalIndex === currentIndex && 'bg-washi-deep font-semibold',
                                )}
                            >
                                <StatusDot status={row.status} />
                                <span className="sr-only">{row.status}</span>
                                <span className="min-w-6 text-[0.9375rem] text-gray-600 tabular-nums">
                                    {row.originalIndex + 1}
                                </span>
                                <span className="flex-1 truncate text-ink">{row.value}</span>
                                {(row.timeSpentMs || 0) > 15000 && (
                                    <span title="Took a long time" className="flex shrink-0 items-center">
                                        <Clock aria-hidden="true" className="size-4 text-error-600" weight="bold" />
                                    </span>
                                )}
                                {row.comment && (
                                    <span title={row.comment} className="shrink-0 font-bold text-error-600">
                                        !
                                    </span>
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => onSetRowStatus(row.id, 'valid')}
                                className="flex size-11 shrink-0 items-center justify-center rounded-full text-success-700 hover:bg-success-50"
                                title="Mark valid"
                                aria-label={`Mark item ${row.originalIndex + 1} valid`}
                            >
                                <CheckCircle className="size-5" weight="bold" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onSetRowStatus(row.id, 'invalid', 'Quick Reject')}
                                className="flex size-11 shrink-0 items-center justify-center rounded-full text-error-600 hover:bg-error-50"
                                title="Mark invalid"
                                aria-label={`Mark item ${row.originalIndex + 1} invalid`}
                            >
                                <XCircle className="size-5" weight="bold" />
                            </button>
                        </div>
                    ))
                ) : (
                    <p className="py-4 text-gray-600">No items found</p>
                )}
            </div>
            {filteredRows.length > WINDOW_SIZE && (
                <p className="text-[0.9375rem] text-gray-600">
                    Showing {windowStart + 1} to {windowStart + visibleRows.length} of {filteredRows.length}, search to
                    narrow
                </p>
            )}
        </div>
    );
}
