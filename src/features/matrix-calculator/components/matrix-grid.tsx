'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { MAX_SIZE } from '../hooks/use-matrix-calculator';
import { parseEntry } from '../lib/matrix-utils';

const SIZE_OPTIONS = Array.from({ length: MAX_SIZE }, (_, i) => i + 1);

/** The square brackets a matrix is written between. */
export function Brackets({ children }: { children: ReactNode }) {
    return (
        <div className="relative w-fit max-w-full px-3 py-2">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-2.5 border-2 border-r-0 border-current" />
            <span aria-hidden="true" className="absolute inset-y-0 right-0 w-2.5 border-2 border-l-0 border-current" />
            <div className="max-w-full overflow-x-auto p-1">{children}</div>
        </div>
    );
}

function SizeSelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
    return (
        <label className="flex items-center gap-2 text-ink">
            {label}
            <select
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="field w-20! cursor-pointer"
            >
                {SIZE_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                        {s}
                    </option>
                ))}
            </select>
        </label>
    );
}

interface MatrixGridProps {
    cells: string[][];
    label: string;
    onCellChange: (r: number, c: number, v: string) => void;
    onPaste: (r: number, c: number, text: string) => boolean;
    onRandomize: () => void;
    onClear: () => void;
    onRowsChange?: (v: number) => void;
    onColsChange?: (v: number) => void;
}

export function MatrixGrid({
    cells,
    label,
    onCellChange,
    onPaste,
    onRandomize,
    onClear,
    onRowsChange,
    onColsChange,
}: MatrixGridProps) {
    const rows = cells.length;
    const cols = cells[0].length;

    return (
        <div className="max-w-full min-w-0 text-ink">
            <h2 className="text-xl font-semibold">
                {label}, {rows} × {cols}
            </h2>
            <div className="mt-2 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {onRowsChange && <SizeSelect label="Rows" value={rows} onChange={onRowsChange} />}
                {onColsChange && <SizeSelect label="Columns" value={cols} onChange={onColsChange} />}
            </div>
            <Brackets>
                <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 3.25rem)` }}>
                    {cells.map((row, r) =>
                        row.map((text, c) => (
                            <input
                                key={`${r}-${c}`}
                                type="text"
                                value={text}
                                placeholder="0"
                                aria-label={`${label} row ${r + 1} column ${c + 1}`}
                                aria-invalid={parseEntry(text) === null}
                                onChange={(e) => onCellChange(r, c, e.target.value)}
                                onPaste={(e) => {
                                    if (onPaste(r, c, e.clipboardData.getData('text'))) e.preventDefault();
                                }}
                                className={cn(
                                    'h-11 w-full border-b-2 border-gray-300 bg-surface text-center font-mono text-ink placeholder:text-gray-600',
                                    'aria-invalid:border-error-600 aria-invalid:bg-error-50',
                                )}
                            />
                        )),
                    )}
                </div>
            </Brackets>
            <div className="mt-1 flex gap-x-5">
                <button
                    type="button"
                    onClick={onRandomize}
                    aria-label={`Fill ${label} with random numbers`}
                    className="link-action"
                >
                    Fill at random
                </button>
                <button type="button" onClick={onClear} aria-label={`Clear ${label}`} className="link-action">
                    Empty it
                </button>
            </div>
        </div>
    );
}
