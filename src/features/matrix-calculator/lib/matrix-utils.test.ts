import { describe, expect, it } from 'vitest';
import type { Matrix, Rational } from '../types';
import {
    determinant,
    formatNum,
    inverseMatrix,
    matrixPower,
    multiplyMatrices,
    parseEntry,
    rankMatrix,
    splitPastedMatrix,
    traceMatrix,
} from './matrix-utils';

const entry = (text: string): Rational => {
    const parsed = parseEntry(text);
    if (!parsed) throw new Error(`bad entry ${text}`);
    return parsed;
};
const matrix = (rows: (string | number)[][]): Matrix => rows.map((row) => row.map((v) => entry(String(v))));
const show = (m: Matrix, fraction = false) => m.map((row) => row.map((v) => formatNum(v, fraction)));

describe('matrix utils', () => {
    const singular = matrix([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
    ]);
    const a = matrix([
        [4, 7],
        [2, 6],
    ]);

    it('detects singular matrices exactly', () => {
        expect(formatNum(determinant(singular))).toBe('0');
        expect(formatNum(rankMatrix(singular))).toBe('2');
        expect(() => inverseMatrix(singular)).toThrow(/not invertible/);
        // 0.1 * 0.6 - 0.2 * 0.3 is exactly 0 here but not in floating point.
        expect(
            formatNum(
                determinant(
                    matrix([
                        [0.1, 0.2],
                        [0.3, 0.6],
                    ]),
                ),
            ),
        ).toBe('0');
    });

    it('computes determinants without rounding', () => {
        expect(
            formatNum(
                determinant(
                    matrix([
                        ['1e10', 0],
                        [0, '1e-10'],
                    ]),
                ),
            ),
        ).toBe('1');
        expect(
            formatNum(
                determinant(
                    matrix([
                        [0, 1],
                        [1, 0],
                    ]),
                ),
            ),
        ).toBe('-1');
        expect(formatNum(determinant(matrix([[-3]])))).toBe('-3');
        expect(formatNum(determinant(a))).toBe('10');
    });

    it('inverts, multiplies and raises to powers', () => {
        expect(show(inverseMatrix(a))).toEqual([
            ['0.6', '-0.7'],
            ['-0.2', '0.4'],
        ]);
        expect(show(inverseMatrix(a), true)).toEqual([
            ['3/5', '-7/10'],
            ['-1/5', '2/5'],
        ]);
        expect(show(multiplyMatrices(a, inverseMatrix(a)))).toEqual([
            ['1', '0'],
            ['0', '1'],
        ]);
        expect(show(matrixPower(a, 0))).toEqual([
            ['1', '0'],
            ['0', '1'],
        ]);
        expect(show(matrixPower(a, 2))).toEqual([
            ['30', '70'],
            ['20', '50'],
        ]);
        expect(show(matrixPower(a, -1))).toEqual(show(inverseMatrix(a)));
        expect(() => matrixPower(a, 1.5)).toThrow(/whole number/);
        expect(() => multiplyMatrices(a, singular)).toThrow(/must match/);
        expect(() => traceMatrix(matrix([[1, 2]]))).toThrow(/square/);
    });

    it('parses and formats entries', () => {
        for (const [text, expected] of [
            ['', '0'],
            ['-0', '0'],
            ['2,5', '2.5'],
            ['-1/3', '-0.3333333333'],
            ['1e400', '1e400'],
        ]) {
            expect(formatNum(entry(text))).toBe(expected);
        }
        for (const text of ['-', '1/0', '1/2/3', 'abc', '1e', '.']) expect(parseEntry(text)).toBeNull();
        expect(splitPastedMatrix('1\t2\n3\t4\n')).toEqual([
            ['1', '2'],
            ['3', '4'],
        ]);
        expect(splitPastedMatrix('1, 2\n3 4')).toEqual([
            ['1', '2'],
            ['3', '4'],
        ]);
    });
});
