'use client';

import { useState, useCallback, useMemo } from 'react';
import { Table, ArrowsDownUp, CaretDown, Plus, X, Funnel, TextT, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { parseDate, parseNumber } from '../lib/data-analyzer';
import type { ColumnSchema, ColumnOverride } from '../types';

// ─── Data Table ────────────────────────────────────────────
export function DataTable({
    schema,
    rows,
    onOverrideChange,
}: {
    schema: ColumnSchema[];
    rows: Record<string, string>[];
    onOverrideChange: (colName: string, override: ColumnOverride) => void;
}): React.ReactElement {
    const [sortCol, setSortCol] = useState<string | null>(null);
    const [sortAsc, setSortAsc] = useState(true);
    const [visibleCount, setVisibleCount] = useState(100);
    const [searchQuery, setSearchQuery] = useState('');
    const [editingCol, setEditingCol] = useState<string | null>(null);

    const visibleSchema = useMemo(() => schema.filter((s) => !s.hidden), [schema]);
    const headers = useMemo(() => visibleSchema.map((s) => s.name), [visibleSchema]);
    const hiddenSchema = schema.filter((s) => s.hidden);

    const handleSort = useCallback(
        (col: string) => {
            if (sortCol === col) {
                setSortAsc((prev) => !prev);
            } else {
                setSortCol(col);
                setSortAsc(true);
            }
        },
        [sortCol],
    );

    const filteredRows = useMemo(() => {
        if (!searchQuery.trim()) return rows;
        const q = searchQuery.toLowerCase();
        return rows.filter((row) =>
            headers.some((h) =>
                String(row[h] || '')
                    .toLowerCase()
                    .includes(q),
            ),
        );
    }, [rows, searchQuery, headers]);

    const sortedRows = useMemo(() => {
        const column = visibleSchema.find((c) => c.name === sortCol);
        if (!column) return filteredRows;
        const key = (row: Record<string, string>) =>
            column.type === 'date'
                ? (parseDate(row[column.name], column.dayFirst) ?? NaN)
                : column.type === 'numeric'
                  ? parseNumber(row[column.name], column.decimal)
                  : NaN;
        const direction = sortAsc ? 1 : -1;
        return [...filteredRows].sort((a, b) => {
            const na = key(a);
            const nb = key(b);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return (na - nb) * direction;
            // Cells without a number or date go last in both directions.
            if (!Number.isNaN(na) || !Number.isNaN(nb)) return Number.isNaN(na) ? 1 : -1;
            return (a[column.name] || '').localeCompare(b[column.name] || '', undefined, { numeric: true }) * direction;
        });
    }, [filteredRows, sortCol, sortAsc, visibleSchema]);
    const displayRows = sortedRows.slice(0, visibleCount);

    return (
        <div className="panel overflow-hidden flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3 border-b border-gray-100 gap-3 shrink-0">
                <div className="flex items-center gap-2">
                    <Table className="w-4 h-4 text-gray-400" weight="duotone" />
                    <h3 className="text-sm font-semibold text-gray-700">Data preview</h3>
                    <span className="text-xs text-gray-400">{filteredRows.length} rows</span>
                </div>
                <div className="relative group min-w-60">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-700 transition-colors">
                        <Funnel className="w-3.5 h-3.5" weight="duotone" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search data..."
                        aria-label="Search data"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full min-h-11 pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-full text-xs focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-400 transition"
                    />
                    {searchQuery && (
                        <button
                            aria-label="Clear search"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-gray-500 hover:text-ink"
                        >
                            <X className="w-3.5 h-3.5" weight="duotone" />
                        </button>
                    )}
                </div>
            </div>
            {hiddenSchema.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 px-5 py-2 border-b border-gray-100 text-xs text-gray-500">
                    Hidden columns:
                    {hiddenSchema.map((col) => (
                        <button
                            key={col.name}
                            onClick={() => onOverrideChange(col.name, { hidden: false })}
                            className="flex min-h-11 items-center gap-1 px-3 py-1 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50"
                        >
                            <Plus className="w-3 h-3" weight="duotone" />
                            {col.name}
                        </button>
                    ))}
                </div>
            )}
            <div className="overflow-auto max-h-100 scrollbar-themed relative">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10 bg-surface shadow-soft">
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 w-12">#</th>
                            {visibleSchema.map((col) => {
                                const h = col.name;
                                return (
                                    <th
                                        key={h}
                                        aria-sort={sortCol === h ? (sortAsc ? 'ascending' : 'descending') : undefined}
                                        className="px-3 py-2 text-left text-xs font-medium text-gray-500 whitespace-nowrap group relative"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                className="flex items-center gap-1 cursor-pointer hover:text-primary-600 flex-1 text-left"
                                                onClick={() => handleSort(h)}
                                                title={`Sort by ${h} (${col.type})`}
                                            >
                                                <TextT
                                                    className={`w-3.5 h-3.5 ${col.type === 'numeric' ? 'text-primary-700' : col.type === 'date' ? 'text-ink' : 'text-gray-500'}`}
                                                    weight="duotone"
                                                />
                                                {h}
                                                <ArrowsDownUp
                                                    className={`w-3 h-3 transition-colors ${
                                                        sortCol === h
                                                            ? 'text-primary-700'
                                                            : 'text-gray-300 group-hover:text-gray-400'
                                                    }`}
                                                    weight="duotone"
                                                />
                                            </button>
                                            <button
                                                onClick={() => setEditingCol(editingCol === h ? null : h)}
                                                aria-label={`Column options for ${h}`}
                                                aria-expanded={editingCol === h}
                                                className="md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 hover:bg-gray-200 rounded text-gray-400 transition-opacity"
                                            >
                                                <CaretDown className="w-3 h-3" weight="duotone" />
                                            </button>
                                        </div>
                                        {editingCol === h && (
                                            <>
                                                <div
                                                    className="fixed inset-0 z-20"
                                                    onClick={() => setEditingCol(null)}
                                                />
                                                <div className="absolute right-0 top-full mt-1 bg-surface border border-gray-200 rounded-lg shadow-soft z-30 py-1 min-w-35 font-normal">
                                                    <div className="px-3 py-1.5 text-xs font-semibold text-gray-400 ">
                                                        Change type
                                                    </div>
                                                    {(['numeric', 'categorical', 'date', 'text'] as const).map((t) => (
                                                        <button
                                                            key={t}
                                                            onClick={() => {
                                                                onOverrideChange(h, { type: t });
                                                                setEditingCol(null);
                                                            }}
                                                            className={`w-full flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs capitalize hover:bg-gray-50 ${col.type === t ? 'text-primary-600 font-medium' : 'text-gray-600'}`}
                                                        >
                                                            {t}
                                                        </button>
                                                    ))}
                                                    <div className="my-1 border-t border-gray-100" />
                                                    <button
                                                        onClick={() => {
                                                            onOverrideChange(h, { hidden: true });
                                                            setEditingCol(null);
                                                        }}
                                                        className="w-full flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs text-error-600 hover:bg-error-50"
                                                    >
                                                        <EyeSlash className="w-3.5 h-3.5" weight="duotone" />
                                                        Hide column
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {displayRows.map((row, idx) => (
                            <tr key={idx} className="border-b border-gray-50 hover:bg-primary-50/40 transition-colors">
                                <td className="px-3 py-1.5 text-xs text-gray-300 font-mono">{idx + 1}</td>
                                {headers.map((h) => (
                                    <td
                                        key={h}
                                        className="px-3 py-1.5 text-gray-600 whitespace-nowrap max-w-50 truncate"
                                        title={row[h]}
                                    >
                                        {row[h] !== undefined && row[h] !== null && row[h] !== '' ? (
                                            row[h]
                                        ) : (
                                            <span className="text-gray-300 ">—</span>
                                        )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredRows.length > visibleCount && (
                    <div className="p-3 border-t border-gray-100 flex justify-center sticky bottom-0 bg-surface/95 z-10">
                        <button
                            onClick={() => setVisibleCount((prev) => prev + 100)}
                            className="min-h-11 px-5 py-2 text-xs font-semibold rounded-full bg-primary-50 text-primary-600 hover:bg-primary-100 hover:text-primary-700 transition-colors shadow-soft"
                        >
                            Load more ({filteredRows.length - visibleCount} remaining rows)
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
