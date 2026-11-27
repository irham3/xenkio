'use client';

import { useState, useCallback } from 'react';
import type { Matrix, MatrixOperation, MatrixResult, MatrixSize } from '../types';
import {
    transposeMatrix,
    addMatrices,
    subtractMatrices,
    multiplyMatrices,
    scalarMultiply,
    traceMatrix,
    determinant,
    inverseMatrix,
    rankMatrix,
    reducedRowEchelon,
    matrixPower,
    parseEntry,
    splitPastedMatrix,
} from '../lib/matrix-utils';

export const MAX_SIZE = 8;
const SQUARE_OPERATIONS: MatrixOperation[] = ['determinant', 'inverse', 'trace', 'power'];

export type MatrixName = 'A' | 'B';

// Cells are kept as typed text in a full-size grid, so partial input such as "-" survives
// and resizing never loses values. The selected size only decides which part is used.
const emptyGrid = () =>
    Array.from({ length: MAX_SIZE }, () => Array<string>(MAX_SIZE).fill(''));

const visible = (grid: string[][], { rows, cols }: MatrixSize) =>
    grid.slice(0, rows).map((row) => row.slice(0, cols));

function toMatrix(cells: string[][], name: MatrixName): Matrix {
    return cells.map((row, i) =>
        row.map((text, j) => {
            const value = parseEntry(text);
            if (!value) {
                throw new Error(`Matrix ${name}, row ${i + 1}, column ${j + 1}: "${text}" is not a number.`);
            }
            return value;
        })
    );
}

export function useMatrixCalculator() {
    const [operation, setOperation] = useState<MatrixOperation>('transpose');
    const [sizes, setSizes] = useState<Record<MatrixName, MatrixSize>>({
        A: { rows: 3, cols: 3 },
        B: { rows: 3, cols: 3 },
    });
    const [grids, setGrids] = useState<Record<MatrixName, string[][]>>(() => ({
        A: emptyGrid(),
        B: emptyGrid(),
    }));
    const [scalar, setScalarText] = useState('2');
    const [power, setPowerText] = useState('2');
    const [result, setResult] = useState<MatrixResult | null>(null);

    const isSquare = SQUARE_OPERATIONS.includes(operation);
    const sizeA = isSquare ? { rows: sizes.A.rows, cols: sizes.A.rows } : sizes.A;
    const sizeB =
        operation === 'add' || operation === 'subtract'
            ? sizeA
            : operation === 'multiply'
              ? { rows: sizeA.cols, cols: sizes.B.cols }
              : sizes.B;
    const cellsA = visible(grids.A, sizeA);
    const cellsB = visible(grids.B, sizeB);

    const updateSize = useCallback((name: MatrixName, size: Partial<MatrixSize>) => {
        setSizes((prev) => ({ ...prev, [name]: { ...prev[name], ...size } }));
        setResult(null);
    }, []);

    const writeCells = useCallback(
        (name: MatrixName, next: (row: number, col: number, current: string) => string) => {
            setGrids((prev) => ({
                ...prev,
                [name]: prev[name].map((row, i) => row.map((text, j) => next(i, j, text))),
            }));
            setResult(null);
        },
        []
    );

    const updateCell = (name: MatrixName, row: number, col: number, value: string) =>
        writeCells(name, (i, j, current) => (i === row && j === col ? value : current));

    /** Fills the grid from the given cell; returns false for a single value. */
    const pasteCells = (name: MatrixName, row: number, col: number, text: string) => {
        // A lone number, including "2,5", is left to the normal paste.
        if (parseEntry(text) !== null) return false;
        const pasted = splitPastedMatrix(text);
        const width = Math.max(0, ...pasted.map((line) => line.length));
        if (pasted.length < 2 && width < 2) return false;

        writeCells(name, (i, j, current) => pasted[i - row]?.[j - col] ?? current);
        const size = name === 'A' ? sizeA : sizeB;
        let rows = Math.min(MAX_SIZE, Math.max(size.rows, row + pasted.length));
        let cols = Math.min(MAX_SIZE, Math.max(size.cols, col + width));
        if (name === 'A' && isSquare) rows = cols = Math.max(rows, cols);
        updateSize(name, { rows, cols });
        return true;
    };

    const randomize = (name: MatrixName) =>
        writeCells(name, () => String(Math.floor(Math.random() * 19) - 9));

    const clear = (name: MatrixName) => writeCells(name, () => '');

    const setScalar = (value: string) => {
        setScalarText(value);
        setResult(null);
    };

    const setPower = (value: string) => {
        setPowerText(value);
        setResult(null);
    };

    const compute = (): MatrixResult => {
        const a = toMatrix(cellsA, 'A');
        const asMatrix = (matrix: Matrix): MatrixResult => ({ type: 'matrix', matrix });

        switch (operation) {
            case 'transpose':
                return asMatrix(transposeMatrix(a));
            case 'add':
                return asMatrix(addMatrices(a, toMatrix(cellsB, 'B')));
            case 'subtract':
                return asMatrix(subtractMatrices(a, toMatrix(cellsB, 'B')));
            case 'multiply':
                return asMatrix(multiplyMatrices(a, toMatrix(cellsB, 'B')));
            case 'scalar-multiply': {
                const k = parseEntry(scalar);
                if (!k || scalar.trim() === '') throw new Error('Enter a number for the scalar k.');
                return asMatrix(scalarMultiply(k, a));
            }
            case 'determinant':
                return { type: 'scalar', scalar: determinant(a) };
            case 'inverse':
                return asMatrix(inverseMatrix(a));
            case 'trace':
                return { type: 'scalar', scalar: traceMatrix(a) };
            case 'rank':
                return { type: 'scalar', scalar: rankMatrix(a) };
            case 'rref':
                return asMatrix(reducedRowEchelon(a));
            case 'power':
                return asMatrix(matrixPower(a, power.trim() === '' ? NaN : Number(power)));
        }
    };

    const calculate = () => {
        try {
            setResult(compute());
        } catch (err) {
            const error = err instanceof Error ? err.message : 'An error occurred during calculation.';
            setResult({ type: 'error', error });
        }
    };

    const changeOperation = useCallback((op: MatrixOperation) => {
        setOperation(op);
        setResult(null);
    }, []);

    return {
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
    };
}
