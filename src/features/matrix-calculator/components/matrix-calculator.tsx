'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { Receipt, Worksheet } from '@/components/tools/worksheet';
import { useMatrixCalculator, MAX_SIZE } from '../hooks/use-matrix-calculator';
import { formatNum, MAX_POWER } from '../lib/matrix-utils';
import type { Matrix, OperationDef } from '../types';
import { Brackets, MatrixGrid } from './matrix-grid';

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

const CHOICES = OPERATIONS.map((op) => ({ value: op.id, label: `${op.label} ${op.symbol}` }));

function ResultMatrix({ matrix, asFraction }: { matrix: Matrix; asFraction: boolean }) {
    const cols = matrix[0]?.length ?? 0;
    return (
        <Brackets>
            <div className="inline-grid gap-x-4 gap-y-2" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
                {matrix.map((row, r) =>
                    row.map((value, c) => (
                        <span key={`${r}-${c}`} className="text-right font-mono whitespace-nowrap">
                            {formatNum(value, asFraction)}
                        </span>
                    )),
                )}
            </div>
        </Brackets>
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

    const answered = result && result.type !== 'error';

    return (
        <Worksheet
            aside={
                <Receipt
                    label={`Result of ${currentOp.symbol}`}
                    value={result?.type === 'scalar' ? formatNum(result.scalar, asFraction) : answered ? '' : '?'}
                    rows={
                        result?.type === 'matrix'
                            ? [{ label: 'Size', value: `${result.matrix.length} × ${result.matrix[0]?.length ?? 0}` }]
                            : []
                    }
                >
                    {result?.type === 'matrix' && <ResultMatrix matrix={result.matrix} asFraction={asFraction} />}
                    {!result && <p>Fill in the numbers and press Calculate</p>}
                    {result?.type === 'error' && <ErrorSlip>{result.error}</ErrorSlip>}
                    {answered && (
                        <div className="mt-3">
                            <label className="flex min-h-11 cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={asFraction}
                                    onChange={(e) => setAsFraction(e.target.checked)}
                                    className="size-[1.125rem] accent-primary"
                                />
                                Exact fractions
                            </label>
                            <button type="button" onClick={copyResult} className="link-action">
                                {copied ? 'Copied' : 'Copy result'}
                            </button>
                        </div>
                    )}
                </Receipt>
            }
        >
            <Choices
                legend="Operation"
                name="matrix-operation"
                value={operation}
                options={CHOICES}
                onChange={changeOperation}
            />
            <p className="text-gray-600">{currentOp.description}</p>

            <div className="mt-6 flex flex-wrap items-start gap-x-10 gap-y-8">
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
                {currentOp.isBinary && (
                    <MatrixGrid
                        cells={cellsB}
                        label="Matrix B"
                        onCellChange={(r, c, v) => updateCell('B', r, c, v)}
                        onPaste={(r, c, text) => pasteCells('B', r, c, text)}
                        onRandomize={() => randomize('B')}
                        onClear={() => clear('B')}
                        onRowsChange={
                            sizeBFollowsA || operation === 'multiply' ? undefined : (rows) => updateSize('B', { rows })
                        }
                        onColsChange={sizeBFollowsA ? undefined : (cols) => updateSize('B', { cols })}
                    />
                )}
            </div>

            <div className="mt-4 space-y-2 text-gray-600">
                <p>Fractions such as 3/4 work, empty cells count as 0, and you can paste from a spreadsheet</p>
                {sizeBFollowsA && (
                    <p>
                        Matrix B size follows Matrix A ({sizeA.rows} × {sizeA.cols})
                    </p>
                )}
                {operation === 'multiply' && <p>Matrix B rows match Matrix A columns ({sizeA.cols})</p>}
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-4">
                {currentOp.requiresSquare && (
                    <label className="font-medium text-ink">
                        Size (square)
                        <select
                            id="matrix-square-size"
                            value={sizeA.rows}
                            onChange={(e) => {
                                const n = Number(e.target.value);
                                updateSize('A', { rows: n, cols: n });
                            }}
                            className="field mt-1 w-28! cursor-pointer"
                        >
                            {SIZE_OPTIONS.map((s) => (
                                <option key={s} value={s}>
                                    {s} × {s}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {currentOp.hasScalarInput && (
                    <label className="font-medium text-ink">
                        Scalar value (k)
                        <input
                            id="matrix-scalar"
                            type="text"
                            value={scalar}
                            onChange={(e) => setScalar(e.target.value)}
                            className="field mt-1 w-28!"
                        />
                    </label>
                )}
                {currentOp.hasPowerInput && (
                    <label className="font-medium text-ink">
                        Power (n), from -{MAX_POWER} to {MAX_POWER}
                        <input
                            id="matrix-power"
                            type="number"
                            step="1"
                            min={-MAX_POWER}
                            max={MAX_POWER}
                            value={power}
                            onChange={(e) => setPower(e.target.value)}
                            className="field mt-1 block w-28!"
                        />
                    </label>
                )}
                <button type="button" onClick={calculate} className="btn-primary">
                    Calculate {currentOp.symbol}
                </button>
            </div>
        </Worksheet>
    );
}
