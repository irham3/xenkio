'use client';

import { useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash, X } from '@phosphor-icons/react/dist/ssr';
import { splitCells } from '../lib/parse';

// ── Types ──────────────────────────────────────────────────────────────────

interface ColumnDef {
    label: string;
    placeholder?: string;
}

interface DataTableEditorProps {
    columns: ColumnDef[];
    /** 2D array: rows x cols of string values */
    data: string[][];
    onChange: (data: string[][]) => void;
    /** For contingency & anova: allow adding/removing columns */
    allowAddColumns?: boolean;
    minRows?: number;
    minCols?: number;
}

const isNumberText = (value: string) => Number.isFinite(Number(value.replace(',', '.')));
const isPartial = (value: string) => /^[+-]?\.?$|^[+-]?(\d+[.,]?\d*|\.\d+)e[+-]?$/i.test(value);

function focusCell(row: number, col: number) {
    // Deferred so that a row added by the same key press exists.
    setTimeout(() => {
        document.querySelector<HTMLInputElement>(`[data-cell="${row}-${col}"]`)?.focus();
    }, 0);
}

// ── Component ──────────────────────────────────────────────────────────────

export function DataTableEditor({
    columns,
    data,
    onChange,
    allowAddColumns = false,
    minRows = 1,
    minCols = 2,
}: DataTableEditorProps) {
    const numCols = columns.length;
    const numRows = data.length;

    // ── Cell update ──
    const updateCell = useCallback(
        (row: number, col: number, value: string) => {
            // Allow empty, numbers (with . or , decimals) and numbers still being typed
            if (!isNumberText(value) && !isPartial(value)) return;
            const next = data.map((r) => [...r]);
            next[row][col] = value;
            onChange(next);
        },
        [data, onChange],
    );

    /** Spreads a pasted block over the grid; returns false for a single value. */
    const pasteCells = (row: number, col: number, text: string) => {
        if (isNumberText(text.trim())) return false;
        let pasted: string[][];
        try {
            pasted = splitCells(text);
        } catch {
            return false;
        }
        if (numCols === 1) pasted = pasted.flat().map((value) => [value]);
        if (pasted.length === 0) return false;

        const pastedWidth = Math.max(...pasted.map((r) => r.length));
        const width = allowAddColumns ? Math.max(numCols, col + pastedWidth) : numCols;
        const height = Math.max(numRows, row + pasted.length);
        onChange(
            Array.from({ length: height }, (_, i) =>
                Array.from(
                    { length: width },
                    (_, j) => pasted[i - row]?.[j - col] ?? data[i]?.[j] ?? '',
                ),
            ),
        );
        return true;
    };

    // ── Row operations ──
    const addRow = useCallback(() => {
        const newRow = Array(numCols).fill('');
        onChange([...data, newRow]);
    }, [data, numCols, onChange]);

    const removeRow = useCallback(
        (index: number) => {
            if (numRows <= minRows) return;
            onChange(data.filter((_, i) => i !== index));
        },
        [data, numRows, minRows, onChange],
    );

    // ── Column operations (for anova & contingency) ──
    const addColumn = useCallback(() => {
        const newData = data.map((r) => [...r, '']);
        onChange(newData);
    }, [data, onChange]);

    const removeColumn = useCallback(
        (colIndex: number) => {
            if (numCols <= minCols) return;
            const newData = data.map((r) => r.filter((_, j) => j !== colIndex));
            onChange(newData);
        },
        [data, numCols, minCols, onChange],
    );

    // ── Determine cell style based on validity ──
    const cellClass = (value: string) => {
        return isNumberText(value) || isPartial(value) ? '' : 'ring-2 ring-red-300 bg-error-50';
    };

    // ── Keyboard navigation ──
    const handleKeyDown = (
        e: React.KeyboardEvent<HTMLInputElement>,
        row: number,
        col: number,
    ) => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (row === numRows - 1) addRow();
            focusCell(row + 1, col);
        } else if (e.key === 'ArrowUp' && row > 0) {
            e.preventDefault();
            focusCell(row - 1, col);
        } else if (
            e.key === 'Tab' && !e.shiftKey && col === numCols - 1 && row === numRows - 1 &&
            data[row].some((v) => v !== '')
        ) {
            // Auto-add row when tabbing past a filled last row; an empty one lets focus leave
            e.preventDefault();
            addRow();
            focusCell(row + 1, 0);
        }
    };

    return (
        <div className="space-y-3">
            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                    {/* Header */}
                    <thead>
                        <tr>
                            <th className="w-10 px-2 py-2 text-xs font-semibold text-gray-400 text-center border-b border-gray-200">
                                #
                            </th>
                            {columns.map((col, ci) => (
                                <th
                                    key={ci}
                                    className="px-2 py-2 text-xs font-semibold text-gray-600 text-left border-b border-gray-200"
                                >
                                    <div className="flex items-center gap-1.5">
                                        <span>{col.label}</span>
                                        {allowAddColumns && numCols > minCols && (
                                            <button
                                                onClick={() => removeColumn(ci)}
                                                className="p-0.5 rounded hover:bg-error-50 text-gray-400 hover:text-error-500 transition-colors"
                                                title={`Remove ${col.label}`}
                                                aria-label={`Remove ${col.label}`}
                                            >
                                                <X className="w-3 h-3"  weight="duotone"/>
                                            </button>
                                        )}
                                    </div>
                                </th>
                            ))}
                            <th className="w-9 border-b border-gray-200" />
                        </tr>
                    </thead>

                    {/* Body */}
                    <tbody>
                        {data.map((row, ri) => (
                            <tr
                                key={ri}
                                className="group hover:bg-primary-50/30 transition-colors"
                            >
                                {/* Row number */}
                                <td className="px-2 py-1 text-xs text-gray-400 text-center font-mono border-b border-gray-100">
                                    {ri + 1}
                                </td>

                                {/* Cells */}
                                {row.map((cell, ci) => (
                                    <td
                                        key={ci}
                                        className="px-1 py-1 border-b border-gray-100"
                                    >
                                        <Input
                                            data-cell={`${ri}-${ci}`}
                                            type="text"
                                            inputMode="decimal"
                                            value={cell}
                                            onChange={(e) =>
                                                updateCell(ri, ci, e.target.value)
                                            }
                                            onKeyDown={(e) =>
                                                handleKeyDown(e, ri, ci)
                                            }
                                            onPaste={(e) => {
                                                if (pasteCells(ri, ci, e.clipboardData.getData('text'))) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            aria-label={`${columns[ci]?.label} row ${ri + 1}`}
                                            placeholder={
                                                columns[ci]?.placeholder ?? '0'
                                            }
                                            className={`h-8 text-sm font-mono text-center px-2 ${cellClass(cell)} transition-colors`}
                                        />
                                    </td>
                                ))}

                                {/* Delete row button */}
                                <td className="px-1 py-1 border-b border-gray-100">
                                    <button
                                        onClick={() => removeRow(ri)}
                                        disabled={numRows <= minRows}
                                        className="p-1 rounded opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-error-50 text-gray-400 hover:text-error-500 transition-opacity disabled:opacity-0"
                                        title="Remove row"
                                        aria-label={`Remove row ${ri + 1}`}
                                    >
                                        <Trash className="w-3.5 h-3.5"  weight="duotone"/>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRow}
                    className="h-7 text-xs gap-1 text-gray-600"
                >
                    <Plus className="w-3 h-3"  weight="duotone"/>
                    Add row
                </Button>
                {allowAddColumns && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            addColumn();
                        }}
                        className="h-7 text-xs gap-1 text-gray-600"
                    >
                        <Plus className="w-3 h-3"  weight="duotone"/>
                        Add column
                    </Button>
                )}
                <span className="text-xs text-gray-400 ml-auto">
                    {numRows} row{numRows !== 1 ? 's' : ''}
                    {allowAddColumns ? `, ${numCols} col${numCols !== 1 ? 's' : ''}` : ''}
                    {' · Enter or ↓ adds a row'}
                </span>
            </div>
        </div>
    );
}

// ── Helper: convert form data to paste-format string ──────────────────────

/** Convert 2D string array to text. Rows that are entirely empty are left out. */
export function formDataToText(data: string[][]): string {
    return data
        .filter((r) => r.some((v) => v.trim() !== ''))
        .map((r) => r.map((v) => v.replace(',', '.')).join('\t'))
        .join('\n');
}

/** Pad or trim rows of cells into a grid with `cols` columns and at least `minRows` rows. */
export function toGrid(rows: string[][], cols: number, minRows: number): string[][] {
    return Array.from({ length: Math.max(rows.length, minRows) }, (_, i) =>
        Array.from({ length: cols }, (_, j) => rows[i]?.[j] ?? ''),
    );
}

/** Create an empty form data grid. */
export function createEmptyFormData(rows: number, cols: number): string[][] {
    return toGrid([], cols, rows);
}
