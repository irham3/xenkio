'use client';

import { useCallback } from 'react';
import { X } from '@phosphor-icons/react/dist/ssr';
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
                Array.from({ length: width }, (_, j) => pasted[i - row]?.[j - col] ?? data[i]?.[j] ?? ''),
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
        return isNumberText(value) || isPartial(value) ? '' : 'border-error-600! bg-error-50!';
    };

    // ── Keyboard navigation ──
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (row === numRows - 1) addRow();
            focusCell(row + 1, col);
        } else if (e.key === 'ArrowUp' && row > 0) {
            e.preventDefault();
            focusCell(row - 1, col);
        } else if (
            e.key === 'Tab' &&
            !e.shiftKey &&
            col === numCols - 1 &&
            row === numRows - 1 &&
            data[row].some((v) => v !== '')
        ) {
            // Auto-add row when tabbing past a filled last row; an empty one lets focus leave
            e.preventDefault();
            addRow();
            focusCell(row + 1, 0);
        }
    };

    const removeButton =
        'inline-flex size-11 shrink-0 items-center justify-center text-gray-600 hover:text-error-600 disabled:invisible';

    return (
        <div>
            <div className="overflow-x-auto">
                <table className="border-collapse">
                    <thead>
                        <tr className="text-ink">
                            <th className="w-10 px-2 text-center font-medium">#</th>
                            {columns.map((col, ci) => (
                                <th key={ci} className="min-w-28 px-1 text-left font-medium">
                                    <div className="flex min-h-11 items-center justify-between gap-1">
                                        <span>{col.label}</span>
                                        {allowAddColumns && numCols > minCols && (
                                            <button
                                                type="button"
                                                onClick={() => removeColumn(ci)}
                                                className={removeButton}
                                                aria-label={`Remove ${col.label}`}
                                            >
                                                <X className="size-4" weight="bold" aria-hidden="true" />
                                            </button>
                                        )}
                                    </div>
                                </th>
                            ))}
                            <th className="w-11" />
                        </tr>
                    </thead>

                    <tbody>
                        {data.map((row, ri) => (
                            <tr key={ri}>
                                <td className="px-2 text-center font-mono text-gray-600">{ri + 1}</td>
                                {row.map((cell, ci) => (
                                    <td key={ci} className="px-1 py-0.5">
                                        <input
                                            data-cell={`${ri}-${ci}`}
                                            type="text"
                                            inputMode="decimal"
                                            value={cell}
                                            onChange={(e) => updateCell(ri, ci, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(e, ri, ci)}
                                            onPaste={(e) => {
                                                if (pasteCells(ri, ci, e.clipboardData.getData('text'))) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            aria-label={`${columns[ci]?.label} row ${ri + 1}`}
                                            placeholder={columns[ci]?.placeholder ?? '0'}
                                            className={`h-11 w-full border-b-2 border-gray-300 bg-surface text-center font-mono text-ink placeholder:text-gray-600 ${cellClass(cell)}`}
                                        />
                                    </td>
                                ))}
                                <td>
                                    <button
                                        type="button"
                                        onClick={() => removeRow(ri)}
                                        disabled={numRows <= minRows}
                                        className={removeButton}
                                        aria-label={`Remove row ${ri + 1}`}
                                    >
                                        <X className="size-4" weight="bold" aria-hidden="true" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-wrap items-center gap-x-5">
                <button type="button" onClick={addRow} className="link-action">
                    Add row
                </button>
                {allowAddColumns && (
                    <button type="button" onClick={addColumn} className="link-action">
                        Add column
                    </button>
                )}
                <span className="text-gray-600">
                    {numRows} row{numRows !== 1 ? 's' : ''}
                    {allowAddColumns ? `, ${numCols} column${numCols !== 1 ? 's' : ''}` : ''}. Enter or ↓ adds a row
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
