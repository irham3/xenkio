'use client';

import { useState } from 'react';
import { Shuffle, Trash, Copy, Check, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useMatrixCalculator, MAX_SIZE } from '../hooks/use-matrix-calculator';
import { formatNum, parseEntry, MAX_POWER } from '../lib/matrix-utils';
import type { Matrix, OperationDef } from '../types';

const OPERATIONS: OperationDef[] = [
    {
        id: 'transpose',
        label: 'Transpose',
        symbol: 'Aᵀ',
        description: 'Swap rows and columns',
        isBinary: false,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'add',
        label: 'Addition',
        symbol: 'A + B',
        description: 'Add two matrices',
        isBinary: true,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'subtract',
        label: 'Subtraction',
        symbol: 'A − B',
        description: 'Subtract two matrices',
        isBinary: true,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'multiply',
        label: 'Multiplication',
        symbol: 'A × B',
        description: 'Multiply two matrices',
        isBinary: true,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'scalar-multiply',
        label: 'Scalar × Matrix',
        symbol: 'k × A',
        description: 'Multiply matrix by a number',
        isBinary: false,
        requiresSquare: false,
        hasScalarInput: true,
        hasPowerInput: false,
    },
    {
        id: 'determinant',
        label: 'Determinant',
        symbol: '|A|',
        description: 'Calculate matrix determinant',
        isBinary: false,
        requiresSquare: true,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'inverse',
        label: 'Inverse',
        symbol: 'A⁻¹',
        description: 'Calculate matrix inverse',
        isBinary: false,
        requiresSquare: true,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'trace',
        label: 'Trace',
        symbol: 'tr(A)',
        description: 'Sum of diagonal elements',
        isBinary: false,
        requiresSquare: true,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'rank',
        label: 'Rank',
        symbol: 'rank(A)',
        description: 'Calculate matrix rank',
        isBinary: false,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'rref',
        label: 'Row reduce',
        symbol: 'rref(A)',
        description: 'Reduced row echelon form',
        isBinary: false,
        requiresSquare: false,
        hasScalarInput: false,
        hasPowerInput: false,
    },
    {
        id: 'power',
        label: 'Power',
        symbol: 'Aⁿ',
        description: 'Raise matrix to power',
        isBinary: false,
        requiresSquare: true,
        hasScalarInput: false,
        hasPowerInput: true,
    },
];

const SIZE_OPTIONS = Array.from({ length: MAX_SIZE }, (_, i) => i + 1);

function SizeSelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
    return (
        <label className="flex items-center gap-1">
            {label}:
            <select
                value={value}
                onChange={(e) => onChange(Number(e.target.value))}
                className="border border-gray-200 rounded px-1 py-0.5 text-xs bg-surface cursor-pointer"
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

function MatrixGrid({
    cells,
    label,
    onCellChange,
    onPaste,
    onRandomize,
    onClear,
    onRowsChange,
    onColsChange,
}: {
    cells: string[][];
    label: string;
    onCellChange: (r: number, c: number, v: string) => void;
    onPaste: (r: number, c: number, text: string) => boolean;
    onRandomize: () => void;
    onClear: () => void;
    onRowsChange?: (v: number) => void;
    onColsChange?: (v: number) => void;
}) {
    const rows = cells.length;
    const cols = cells[0].length;
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-ink text-sm">{label}</span>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                    {onRowsChange && <SizeSelect label="Rows" value={rows} onChange={onRowsChange} />}
                    {onColsChange && <SizeSelect label="Columns" value={cols} onChange={onColsChange} />}
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={onRandomize}
                        title="Fill random"
                        aria-label={`Fill ${label} with random numbers`}
                        className="p-1.5 rounded text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                    >
                        <Shuffle className="w-3.5 h-3.5" weight="duotone" />
                    </button>
                    <button
                        onClick={onClear}
                        title="Clear"
                        aria-label={`Clear ${label}`}
                        className="p-1.5 rounded text-gray-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                    >
                        <Trash className="w-3.5 h-3.5" weight="duotone" />
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto p-1">
                <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                    {cells.map((row, r) =>
                        row.map((text, c) => {
                            const invalid = parseEntry(text) === null;
                            return (
                                <input
                                    key={`${r}-${c}`}
                                    type="text"
                                    value={text}
                                    placeholder="0"
                                    aria-label={`${label} row ${r + 1} column ${c + 1}`}
                                    aria-invalid={invalid}
                                    onChange={(e) => onCellChange(r, c, e.target.value)}
                                    onPaste={(e) => {
                                        if (onPaste(r, c, e.clipboardData.getData('text'))) e.preventDefault();
                                    }}
                                    className={cn(
                                        'text-center text-sm font-mono border border-gray-200 rounded-md bg-surface',
                                        'focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400',
                                        'transition-colors hover:border-gray-300 aria-invalid:border-red-400 aria-invalid:bg-error-50',
                                        cols <= 3 ? 'w-14 h-10' : cols === 4 ? 'w-12 h-10' : 'w-11 h-9',
                                    )}
                                />
                            );
                        }),
                    )}
                </div>
            </div>

            <div className="text-xs text-gray-400 font-mono">
                {rows} × {cols}
            </div>
        </div>
    );
}

function ResultMatrix({ matrix, asFraction }: { matrix: Matrix; asFraction: boolean }) {
    const cols = matrix[0]?.length ?? 0;
    return (
        <div className="overflow-x-auto">
            <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
                {matrix.map((row, r) =>
                    row.map((val, c) => (
                        <div
                            key={`${r}-${c}`}
                            className="flex items-center justify-center min-w-16 h-10 px-2 whitespace-nowrap text-sm font-mono bg-primary-50 border border-primary-100 rounded-md text-primary-800"
                        >
                            {formatNum(val, asFraction)}
                        </div>
                    )),
                )}
            </div>
        </div>
    );
}

export function MatrixCalculator() {
    const {
        operation,
        sizeA,
        cellsA,
        cellsB,
        scalar,
        power,
        result,
        changeOperation,
        updateSize,
        updateCell,
        pasteCells,
        setScalar,
        setPower,
        randomize,
        clear,
        calculate,
    } = useMatrixCalculator();

    const [copied, setCopied] = useState(false);
    const [asFraction, setAsFraction] = useState(false);

    const currentOp = OPERATIONS.find((o) => o.id === operation) ?? OPERATIONS[0];
    const sizeBFollowsA = operation === 'add' || operation === 'subtract';

    const copyResult = () => {
        if (!result || result.type === 'error') return;
        const text =
            result.type === 'scalar'
                ? formatNum(result.scalar, asFraction)
                : result.matrix.map((row) => row.map((v) => formatNum(v, asFraction)).join('\t')).join('\n');
        navigator.clipboard.writeText(text).then(
            () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
            },
            () => toast.error('Could not copy to the clipboard'),
        );
    };

    return (
        <div className="space-y-8">
            {/* Operation Selector */}
            <div>
                <p className="text-xs text-gray-400 mb-3 font-semibold">Operation</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {OPERATIONS.map((op) => (
                        <button
                            key={op.id}
                            onClick={() => changeOperation(op.id)}
                            className={cn(
                                'flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border text-center transition-colors text-xs',
                                operation === op.id
                                    ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm'
                                    : 'border-gray-200 bg-surface text-gray-600 hover:border-primary-200 hover:bg-primary-50/50',
                            )}
                        >
                            <span
                                className={cn(
                                    'text-lg font-semibold font-mono leading-none',
                                    operation === op.id ? 'text-primary-600' : 'text-gray-600',
                                )}
                            >
                                {op.symbol}
                            </span>
                            <span className="font-medium leading-tight">{op.label}</span>
                            <span className="text-xs text-gray-500 leading-tight hidden sm:block">
                                {op.description}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Matrix A */}
                <div className="panel p-5">
                    <MatrixGrid
                        cells={cellsA}
                        label="Matrix A"
                        onCellChange={(r, c, v) => updateCell('A', r, c, v)}
                        onPaste={(r, c, text) => pasteCells('A', r, c, text)}
                        onRandomize={() => randomize('A')}
                        onClear={() => clear('A')}
                        onRowsChange={currentOp.requiresSquare ? undefined : (rows) => updateSize('A', { rows })}
                        onColsChange={currentOp.requiresSquare ? undefined : (cols) => updateSize('A', { cols })}
                    />
                    <p className="mt-2 text-xs text-gray-400">
                        Fractions such as 3/4 work, empty cells count as 0, and you can paste from a spreadsheet
                    </p>
                    {currentOp.requiresSquare && (
                        <div className="mt-3">
                            <label htmlFor="matrix-square-size" className="text-xs text-gray-600 block mb-1">
                                Size (square)
                            </label>
                            <select
                                id="matrix-square-size"
                                value={sizeA.rows}
                                onChange={(e) => {
                                    const n = Number(e.target.value);
                                    updateSize('A', { rows: n, cols: n });
                                }}
                                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-surface cursor-pointer"
                            >
                                {SIZE_OPTIONS.map((s) => (
                                    <option key={s} value={s}>
                                        {s} × {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Scalar Input */}
                    {currentOp.hasScalarInput && (
                        <div className="mt-4 space-y-1">
                            <label htmlFor="matrix-scalar" className="text-xs text-gray-600 block">
                                Scalar value (k)
                            </label>
                            <input
                                id="matrix-scalar"
                                type="text"
                                value={scalar}
                                onChange={(e) => setScalar(e.target.value)}
                                className="field px-3 text-sm w-28"
                            />
                        </div>
                    )}

                    {/* Power Input */}
                    {currentOp.hasPowerInput && (
                        <div className="mt-4 space-y-1">
                            <label htmlFor="matrix-power" className="text-xs text-gray-600 block">
                                Power value (n)
                            </label>
                            <input
                                id="matrix-power"
                                type="number"
                                step="1"
                                min={-MAX_POWER}
                                max={MAX_POWER}
                                value={power}
                                onChange={(e) => setPower(e.target.value)}
                                className="field px-3 text-sm w-28"
                            />
                            <p className="text-xs text-gray-500">
                                Whole number from -{MAX_POWER} to {MAX_POWER}, negatives use the inverse
                            </p>
                        </div>
                    )}
                </div>

                {/* Matrix B (binary only) */}
                {currentOp.isBinary && (
                    <div className="panel p-5">
                        <MatrixGrid
                            cells={cellsB}
                            label="Matrix B"
                            onCellChange={(r, c, v) => updateCell('B', r, c, v)}
                            onPaste={(r, c, text) => pasteCells('B', r, c, text)}
                            onRandomize={() => randomize('B')}
                            onClear={() => clear('B')}
                            onRowsChange={
                                sizeBFollowsA || operation === 'multiply'
                                    ? undefined
                                    : (rows) => updateSize('B', { rows })
                            }
                            onColsChange={sizeBFollowsA ? undefined : (cols) => updateSize('B', { cols })}
                        />
                        {sizeBFollowsA && (
                            <p className="mt-3 text-xs text-gray-500">
                                Matrix B size follows Matrix A ({sizeA.rows} × {sizeA.cols})
                            </p>
                        )}
                        {operation === 'multiply' && (
                            <p className="mt-3 text-xs text-gray-500">
                                Matrix B rows match Matrix A columns ({sizeA.cols})
                            </p>
                        )}
                    </div>
                )}

                {/* Placeholder when unary */}
                {!currentOp.isBinary && (
                    <EmptyState className="hidden md:flex rounded-2xl border border-dashed border-gray-200 bg-gray-50">
                        Only uses Matrix A
                    </EmptyState>
                )}
            </div>

            {/* Calculate Button */}
            <div className="flex justify-center">
                <Button onClick={calculate} size="lg" className="px-10 text-base font-semibold">
                    Calculate {currentOp.symbol}
                </Button>
            </div>

            {/* Result */}
            {result && (
                <div className="panel p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-ink">Result</h3>
                        {result.type !== 'error' && (
                            <div className="flex items-center gap-3">
                                <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={asFraction}
                                        onChange={(e) => setAsFraction(e.target.checked)}
                                    />
                                    Exact fractions
                                </label>
                                <button
                                    onClick={copyResult}
                                    className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-primary-600 transition-colors"
                                >
                                    {copied ? (
                                        <Check className="w-3.5 h-3.5 text-success-600" weight="duotone" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" weight="duotone" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                        )}
                    </div>

                    {result.type === 'error' ? (
                        <div
                            role="alert"
                            className="flex items-start gap-2 text-error-600 bg-error-50 border border-red-100 rounded-xl px-4 py-3 text-sm"
                        >
                            <WarningCircle className="w-4 h-4 mt-0.5 shrink-0" weight="duotone" />
                            <span>{result.error}</span>
                        </div>
                    ) : result.type === 'scalar' ? (
                        <div className="flex items-center gap-3 flex-wrap">
                            <div className="text-3xl font-semibold font-mono text-primary-700 break-all">
                                {formatNum(result.scalar, asFraction)}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <ResultMatrix matrix={result.matrix} asFraction={asFraction} />
                            <div className="text-xs text-gray-400 font-mono">
                                {result.matrix.length} × {result.matrix[0]?.length ?? 0}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
