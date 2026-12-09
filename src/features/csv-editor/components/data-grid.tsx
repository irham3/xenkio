'use client';

import { ArrowDown, ArrowUp } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import type { Engine } from '../lib/engine';
import { isNumeric, isTemporal } from '../lib/operations';
import { ident } from '../lib/sql-text';
import { textColumns, viewClauses, type TableInfo, type ViewState } from '../lib/studio';
import type { Cell } from '../lib/writers';

const PAGE = 200;
const OVERSCAN = 8;
const ROW_NUMBER_WIDTH = 76;

interface Page {
    rowids: number[];
    rows: Cell[][];
    /** The table, filter, sort and edit the rows belong to; rows of an older key stay on screen until replaced. */
    key: string;
}

interface DataGridProps {
    engine: Engine;
    table: TableInfo;
    version: number;
    view: ViewState;
    onViewChange: (view: ViewState) => void;
    /** Saves a cell; resolves false when the value was refused. Leave out for a read-only grid. */
    onEdit?: (column: string, rowid: number, before: Cell, after: string) => Promise<boolean>;
    selection?: Set<number>;
    onSelectionChange?: (selection: Set<number>) => void;
    label: string;
}

const columnWidth = (name: string, type: string) => {
    const byType = isNumeric({ name, type }) ? 128 : isTemporal({ name, type }) ? 150 : 200;
    return Math.min(320, Math.max(byType, name.length * 8 + 64));
};

function useRowHeight() {
    const [height, setHeight] = useState(36);
    useEffect(() => {
        // Touch screens get 44 px rows so each cell is a comfortable target.
        const query = window.matchMedia('(pointer: coarse)');
        const update = () => setHeight(query.matches ? 44 : 36);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return height;
}

/** A grid that renders only the rows on screen and reads them from DuckDB a page at a time. */
export function DataGrid({
    engine,
    table,
    version,
    view,
    onViewChange,
    onEdit,
    selection,
    onSelectionChange,
    label,
}: DataGridProps) {
    const gridId = useId();
    const rowHeight = useRowHeight();
    const scrollRef = useRef<HTMLDivElement>(null);
    const [scrollTop, setScrollTop] = useState(0);
    const [viewportHeight, setViewportHeight] = useState(480);
    const [count, setCount] = useState<number | null>(null);
    const [pages, setPages] = useState<Map<number, Page>>(new Map());
    const loading = useRef(new Set<string>());
    const [active, setActive] = useState({ row: 0, col: 0 });
    const [editing, setEditingState] = useState<{ value: string } | null>(null);
    const editingRef = useRef(false);
    // Typed filters, kept until they are applied; a new view from outside replaces them.
    const [draft, setDraft] = useState({ source: view.filters, values: view.filters });
    const filters = draft.source === view.filters ? draft.values : view.filters;
    const [announcement, setAnnouncement] = useState('');

    const { where, orderBy } = useMemo(() => viewClauses(table, view), [table, view]);
    const dataKey = `${table.name}|${where}|${orderBy}|${version}`;
    const dataKeyRef = useRef(dataKey);
    useEffect(() => {
        dataKeyRef.current = dataKey;
    }, [dataKey]);
    const columns = table.columns;
    const widths = useMemo(() => columns.map((column) => columnWidth(column.name, column.type)), [columns]);
    const totalWidth = ROW_NUMBER_WIDTH + widths.reduce((sum, width) => sum + width, 0);

    const setEditing = (next: { value: string } | null) => {
        editingRef.current = next !== null;
        setEditingState(next);
    };
    const setFilters = (values: Record<string, string>) => setDraft({ source: view.filters, values });

    // Filters apply 250 ms after the last key, so typing stays smooth on a million rows.
    useEffect(() => {
        if (JSON.stringify(filters) === JSON.stringify(view.filters)) return;
        const timer = window.setTimeout(() => onViewChange({ ...view, filters }), 250);
        return () => window.clearTimeout(timer);
    }, [filters, onViewChange, view]);

    useLayoutEffect(() => {
        const element = scrollRef.current;
        if (!element) return;
        const observer = new ResizeObserver(() => setViewportHeight(element.clientHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // A new table, filter or edit: count again. Rows refetch below, the old ones stay on screen meanwhile.
    useEffect(() => {
        let cancelled = false;
        engine
            .rows<{ n: number }>(`SELECT count(*)::DOUBLE AS n FROM ${ident(table.name)}${where}`)
            .then(([row]) => {
                if (!cancelled) setCount(row?.n ?? 0);
            })
            .catch(() => {
                if (!cancelled) setCount(0);
            });
        return () => {
            cancelled = true;
        };
    }, [engine, table.name, where, version]);
    const total = count;

    const headerHeight = rowHeight * 2;
    const rowCount = total ?? 0;
    const first = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
    const last = Math.min(rowCount - 1, Math.ceil((scrollTop + viewportHeight) / rowHeight) + OVERSCAN);

    useEffect(() => {
        if (total === null || rowCount === 0) return;
        const needed = new Set<number>();
        for (let index = Math.floor(first / PAGE); index <= Math.floor(last / PAGE); index++) needed.add(index);
        for (const index of needed) {
            const key = dataKey;
            const ticket = `${key}#${index}`;
            if (pages.get(index)?.key === key || loading.current.has(ticket)) continue;
            loading.current.add(ticket);
            engine
                .cells(
                    `SELECT rowid::DOUBLE AS __rid, ${textColumns(table)} FROM ${ident(table.name)}${where}${orderBy} LIMIT ${PAGE} OFFSET ${index * PAGE}`,
                )
                .then(({ rows }) => {
                    loading.current.delete(ticket);
                    if (key !== dataKeyRef.current) return;
                    setPages((current) =>
                        new Map(current).set(index, {
                            key,
                            rowids: rows.map((row) => Number(row[0])),
                            rows: rows.map((row) => row.slice(1)),
                        }),
                    );
                })
                .catch(() => loading.current.delete(ticket));
        }
    }, [dataKey, engine, first, last, orderBy, pages, rowCount, table, total, where]);

    const rowAt = useCallback(
        (index: number) => {
            const page = pages.get(Math.floor(index / PAGE));
            const offset = index % PAGE;
            if (!page || offset >= page.rows.length) return null;
            return { rowid: page.rowids[offset], cells: page.rows[offset] };
        },
        [pages],
    );

    const scrollIntoView = useCallback(
        (row: number, col: number) => {
            const element = scrollRef.current;
            if (!element) return;
            const top = row * rowHeight;
            const bodyHeight = element.clientHeight - headerHeight;
            if (top < element.scrollTop) element.scrollTop = top;
            else if (top + rowHeight > element.scrollTop + bodyHeight) element.scrollTop = top + rowHeight - bodyHeight;
            const left = ROW_NUMBER_WIDTH + widths.slice(0, col).reduce((sum, width) => sum + width, 0);
            const right = left + widths[col];
            if (left - ROW_NUMBER_WIDTH < element.scrollLeft) element.scrollLeft = left - ROW_NUMBER_WIDTH;
            else if (right > element.scrollLeft + element.clientWidth) element.scrollLeft = right - element.clientWidth;
        },
        [headerHeight, rowHeight, widths],
    );

    const moveTo = useCallback(
        (row: number, col: number) => {
            const next = {
                row: Math.max(0, Math.min(rowCount - 1, row)),
                col: Math.max(0, Math.min(columns.length - 1, col)),
            };
            setActive(next);
            scrollIntoView(next.row, next.col);
        },
        [columns.length, rowCount, scrollIntoView],
    );

    const commit = useCallback(
        async (value: string, move: { row: number; col: number } | null) => {
            const row = rowAt(active.row);
            setEditing(null);
            scrollRef.current?.focus();
            if (!row || !onEdit) return;
            const column = columns[active.col];
            const saved = await onEdit(column.name, row.rowid, row.cells[active.col], value);
            if (saved && move) moveTo(move.row, move.col);
        },
        [active, columns, moveTo, onEdit, rowAt],
    );

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // Keys pressed on a header button or a filter box belong to that control.
        if (event.target !== event.currentTarget || editing || rowCount === 0) return;
        const page = Math.max(1, Math.floor((viewportHeight - headerHeight) / rowHeight) - 1);
        const moves: Record<string, [number, number]> = {
            ArrowDown: [1, 0],
            ArrowUp: [-1, 0],
            ArrowRight: [0, 1],
            ArrowLeft: [0, -1],
            PageDown: [page, 0],
            PageUp: [-page, 0],
        };
        if (event.key in moves) {
            event.preventDefault();
            const [down, right] = moves[event.key];
            moveTo(active.row + down, active.col + right);
        } else if (event.key === 'Home') {
            event.preventDefault();
            moveTo(event.ctrlKey || event.metaKey ? 0 : active.row, 0);
        } else if (event.key === 'End') {
            event.preventDefault();
            moveTo(event.ctrlKey || event.metaKey ? rowCount - 1 : active.row, columns.length - 1);
        } else if (event.key === ' ' && event.shiftKey) {
            event.preventDefault();
            const row = rowAt(active.row);
            if (row) toggleRow(row.rowid);
        } else if (onEdit && (event.key === 'Enter' || event.key === 'F2')) {
            event.preventDefault();
            setEditing({ value: rowAt(active.row)?.cells[active.col] ?? '' });
        } else if (onEdit && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            // Typing starts an edit that replaces the cell, as in a spreadsheet.
            event.preventDefault();
            setEditing({ value: event.key });
        }
    };

    const toggleSort = (column: string) => {
        const current = view.sort?.column === column ? view.sort.direction : null;
        const direction = current === null ? 'asc' : current === 'asc' ? 'desc' : null;
        onViewChange({ ...view, sort: direction ? { column, direction } : null });
        setAnnouncement(
            direction ? `Sorted by ${column}, ${direction === 'asc' ? 'ascending' : 'descending'}` : 'Sort removed',
        );
    };

    const toggleRow = (rowid: number) => {
        if (!selection || !onSelectionChange) return;
        const next = new Set(selection);
        if (next.has(rowid)) next.delete(rowid);
        else next.add(rowid);
        onSelectionChange(next);
    };

    const visible: number[] = [];
    for (let index = first; index <= last; index++) visible.push(index);
    const activeId = `${gridId}-cell-${active.row}-${active.col}`;
    const activeLeft = ROW_NUMBER_WIDTH + widths.slice(0, active.col).reduce((sum, width) => sum + width, 0);

    return (
        <div className="space-y-2">
            <p className="sr-only" role="status">
                {announcement}
            </p>
            <div
                ref={scrollRef}
                role="grid"
                aria-label={label}
                aria-rowcount={rowCount + 2}
                aria-colcount={columns.length + 1}
                aria-activedescendant={rowCount > 0 ? activeId : undefined}
                aria-multiselectable={selection ? true : undefined}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
                className="relative h-[min(64vh,36rem)] overflow-auto overscroll-contain rounded-lg border border-gray-200 bg-surface text-sm outline-none [contain:strict] focus-visible:ring-2 focus-visible:ring-primary"
            >
                <div style={{ width: totalWidth, height: headerHeight + rowCount * rowHeight }} className="relative">
                    <div role="rowgroup" className="sticky top-0 z-20" style={{ width: totalWidth }}>
                        <div
                            role="row"
                            aria-rowindex={1}
                            className="flex border-b border-gray-200 bg-washi-deep"
                            style={{ height: rowHeight }}
                        >
                            <div
                                role="columnheader"
                                className="sticky left-0 z-10 flex items-center bg-washi-deep px-3 text-gray-600"
                                style={{ width: ROW_NUMBER_WIDTH, minWidth: ROW_NUMBER_WIDTH }}
                            >
                                <span className="sr-only">Row</span>
                                <span aria-hidden="true">#</span>
                            </div>
                            {columns.map((column, index) => {
                                const sorted = view.sort?.column === column.name ? view.sort.direction : null;
                                return (
                                    <div
                                        key={column.name}
                                        role="columnheader"
                                        aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                                        style={{ width: widths[index], minWidth: widths[index] }}
                                        className="border-l border-gray-200"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleSort(column.name)}
                                            className="flex h-full w-full items-center gap-2 px-3 text-left hover:bg-washi focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                                            title={`Sort by ${column.name}`}
                                        >
                                            <span className="min-w-0 flex-1 truncate font-medium text-ink">
                                                {column.name}
                                            </span>
                                            <span className="shrink-0 font-mono text-xs text-gray-600">
                                                {column.type.toLowerCase()}
                                            </span>
                                            {sorted === 'asc' && (
                                                <ArrowUp
                                                    aria-hidden="true"
                                                    weight="bold"
                                                    className="size-3.5 shrink-0 text-ink"
                                                />
                                            )}
                                            {sorted === 'desc' && (
                                                <ArrowDown
                                                    aria-hidden="true"
                                                    weight="bold"
                                                    className="size-3.5 shrink-0 text-ink"
                                                />
                                            )}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                        <div
                            role="row"
                            aria-rowindex={2}
                            className="flex border-b border-gray-200 bg-surface"
                            style={{ height: rowHeight }}
                        >
                            <div
                                role="gridcell"
                                className="sticky left-0 z-10 bg-surface"
                                style={{ width: ROW_NUMBER_WIDTH, minWidth: ROW_NUMBER_WIDTH }}
                            />
                            {columns.map((column, index) => (
                                <div
                                    key={column.name}
                                    role="gridcell"
                                    className="border-l border-gray-200 p-1"
                                    style={{ width: widths[index], minWidth: widths[index] }}
                                >
                                    <input
                                        type="search"
                                        value={filters[column.name] ?? ''}
                                        onChange={(event) =>
                                            setFilters({ ...filters, [column.name]: event.target.value })
                                        }
                                        onKeyDown={(event) => event.stopPropagation()}
                                        placeholder={isNumeric(column) ? 'Filter, e.g. >10' : 'Filter'}
                                        aria-label={`Filter ${column.name}`}
                                        className="h-full w-full rounded-md bg-washi px-2 text-sm text-ink placeholder:text-gray-600 focus-visible:outline-2 focus-visible:outline-primary"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div role="rowgroup">
                        {visible.map((index) => {
                            const row = rowAt(index);
                            const selected = row ? selection?.has(row.rowid) : false;
                            return (
                                <div
                                    key={index}
                                    role="row"
                                    aria-rowindex={index + 3}
                                    aria-selected={selection ? selected : undefined}
                                    className={cn(
                                        'absolute left-0 flex border-b border-dashed border-gray-200',
                                        selected ? 'bg-primary-50' : 'bg-surface',
                                    )}
                                    style={{
                                        top: headerHeight + index * rowHeight,
                                        height: rowHeight,
                                        width: totalWidth,
                                    }}
                                >
                                    <div
                                        role="rowheader"
                                        className={cn(
                                            'sticky left-0 z-10 flex items-center gap-2 px-3 font-mono text-xs text-gray-600',
                                            selected ? 'bg-primary-50' : 'bg-surface',
                                        )}
                                        style={{ width: ROW_NUMBER_WIDTH, minWidth: ROW_NUMBER_WIDTH }}
                                    >
                                        {row && selection && (
                                            <input
                                                type="checkbox"
                                                tabIndex={-1}
                                                checked={selected}
                                                onChange={() => toggleRow(row.rowid)}
                                                aria-label={`Select row ${index + 1}`}
                                                className="size-4 accent-[var(--color-solid)]"
                                            />
                                        )}
                                        {index + 1}
                                    </div>
                                    {columns.map((column, col) => {
                                        const value = row ? (row.cells[col] ?? null) : null;
                                        const isActive = active.row === index && active.col === col;
                                        return (
                                            <div
                                                key={column.name}
                                                id={`${gridId}-cell-${index}-${col}`}
                                                role="gridcell"
                                                aria-selected={isActive}
                                                onClick={() => setActive({ row: index, col })}
                                                onDoubleClick={() => {
                                                    if (!onEdit || !row) return;
                                                    setActive({ row: index, col });
                                                    setEditing({ value: value ?? '' });
                                                }}
                                                className={cn(
                                                    'flex items-center truncate border-l border-gray-200 px-3',
                                                    isNumeric(column) && 'justify-end font-mono tabular-nums',
                                                    isActive && 'outline-2 -outline-offset-2 outline-primary',
                                                )}
                                                style={{ width: widths[col], minWidth: widths[col] }}
                                            >
                                                {row === null ? (
                                                    <span
                                                        className="h-2 w-16 rounded-sm bg-gray-100"
                                                        aria-hidden="true"
                                                    />
                                                ) : value === null ? (
                                                    <span className="text-gray-500" aria-label="empty" />
                                                ) : (
                                                    <span
                                                        className="truncate text-ink"
                                                        title={value.length > 24 ? value : undefined}
                                                    >
                                                        {value}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>

                    {editing && (
                        <input
                            autoFocus
                            aria-label={`Edit ${columns[active.col]?.name}, row ${active.row + 1}`}
                            defaultValue={editing.value}
                            onFocus={(event) => {
                                const length = event.currentTarget.value.length;
                                event.currentTarget.setSelectionRange(length, length);
                            }}
                            onKeyDown={(event) => {
                                event.stopPropagation();
                                if (event.key === 'Escape') {
                                    event.preventDefault();
                                    setEditing(null);
                                    scrollRef.current?.focus();
                                } else if (event.key === 'Enter') {
                                    event.preventDefault();
                                    void commit(event.currentTarget.value, { row: active.row + 1, col: active.col });
                                } else if (event.key === 'Tab') {
                                    event.preventDefault();
                                    void commit(event.currentTarget.value, {
                                        row: active.row,
                                        col: active.col + (event.shiftKey ? -1 : 1),
                                    });
                                }
                            }}
                            onBlur={(event) => {
                                if (editingRef.current) void commit(event.currentTarget.value, null);
                            }}
                            className="absolute z-30 rounded-sm border-2 border-primary bg-surface px-2.5 text-sm text-ink outline-none"
                            style={{
                                top: headerHeight + active.row * rowHeight,
                                left: activeLeft,
                                width: Math.max(widths[active.col] ?? 160, 200),
                                height: rowHeight,
                            }}
                        />
                    )}
                </div>
                {total === 0 && (
                    <p className="absolute inset-x-0 top-28 text-center text-gray-600">
                        No rows match. Clear a filter or the search.
                    </p>
                )}
            </div>
        </div>
    );
}
