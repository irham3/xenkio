import type { Matrix, Rational } from '../types';

// All arithmetic is exact (BigInt fractions), so singular matrices are detected without a
// tolerance and results carry no floating point noise.

export const MAX_POWER = 50;
const MAX_ENTRY_LENGTH = 40;

function gcd(a: bigint, b: bigint): bigint {
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
}

function rational(num: bigint, den = 1n): Rational {
    if (den === 0n) throw new Error('Division by zero.');
    if (den < 0n) [num, den] = [-num, -den];
    const divisor = gcd(num < 0n ? -num : num, den);
    return { num: num / divisor, den: den / divisor };
}

const ZERO = rational(0n);
const ONE = rational(1n);

const add = (a: Rational, b: Rational) => rational(a.num * b.den + b.num * a.den, a.den * b.den);
const subtract = (a: Rational, b: Rational) => add(a, { num: -b.num, den: b.den });
const multiply = (a: Rational, b: Rational) => rational(a.num * b.num, a.den * b.den);
const divide = (a: Rational, b: Rational) => rational(a.num * b.den, a.den * b.num);

function parseDecimal(text: string): Rational | null {
    const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,3}))?$/i.exec(text);
    if (!match) return null;
    const [, sign, whole, fraction = '', exponent = '0'] = match;
    if (whole + fraction === '') return null;
    const digits = BigInt(sign + whole + fraction);
    const shift = Number(exponent) - fraction.length;
    return shift >= 0 ? rational(digits * 10n ** BigInt(shift)) : rational(digits, 10n ** BigInt(-shift));
}

/** Parses "-3", "2.5", "2,5", "1e-3" or "3/4". An empty cell is 0; anything else invalid is null. */
export function parseEntry(text: string): Rational | null {
    const clean = text.trim().replace('−', '-').replaceAll(',', '.');
    if (clean === '') return ZERO;
    if (clean.length > MAX_ENTRY_LENGTH) return null;
    const parts = clean.split('/').map((part) => parseDecimal(part.trim()));
    const [top, bottom = ONE] = parts;
    if (parts.length > 2 || !top || !bottom || bottom.num === 0n) return null;
    return divide(top, bottom);
}

/** Integers up to 15 digits are shown in full, everything else with 10 significant digits. */
export function formatNum({ num, den }: Rational, asFraction = false): string {
    if (asFraction) return den === 1n ? String(num) : `${num}/${den}`;
    const abs = num < 0n ? -num : num;
    if (abs === 0n || (den === 1n && abs < 10n ** 15n)) return String(num);

    // Scale to about 20 digits in BigInt so that huge values cannot overflow a double.
    const shift = 20 - (String(abs).length - String(den).length);
    const scaled =
        shift >= 0 ? (abs * 10n ** BigInt(shift)) / den : abs / (den * 10n ** BigInt(-shift));
    const [mantissa, scaledExponent] = Number(scaled).toExponential(9).split('e');
    const exponent = Number(scaledExponent) - shift;
    const text =
        exponent >= -7 && exponent < 15
            ? String(Number(`${mantissa}e${exponent}`))
            : `${Number(mantissa)}e${exponent}`;
    return num < 0n ? `-${text}` : text;
}

function assertSquare(matrix: Matrix) {
    if (matrix.some((row) => row.length !== matrix.length)) {
        throw new Error('This operation needs a square matrix (rows = columns).');
    }
}

export function identityMatrix(size: number): Matrix {
    return Array.from({ length: size }, (_, i) =>
        Array.from({ length: size }, (_, j) => (i === j ? ONE : ZERO))
    );
}

export function transposeMatrix(matrix: Matrix): Matrix {
    return matrix[0].map((_, j) => matrix.map((row) => row[j]));
}

function combine(a: Matrix, b: Matrix, operation: typeof add): Matrix {
    if (a.length !== b.length || a[0].length !== b[0].length) {
        throw new Error('Addition and subtraction need two matrices of the same size.');
    }
    return a.map((row, i) => row.map((value, j) => operation(value, b[i][j])));
}

export const addMatrices = (a: Matrix, b: Matrix) => combine(a, b, add);
export const subtractMatrices = (a: Matrix, b: Matrix) => combine(a, b, subtract);

export function multiplyMatrices(a: Matrix, b: Matrix): Matrix {
    if (a[0].length !== b.length) {
        throw new Error(
            `Matrix multiplication: the number of columns in Matrix A (${a[0].length}) must match the number of rows in Matrix B (${b.length}).`
        );
    }
    return a.map((row) =>
        b[0].map((_, j) =>
            row.reduce((sum, value, k) => add(sum, multiply(value, b[k][j])), ZERO)
        )
    );
}

export function scalarMultiply(scalar: Rational, matrix: Matrix): Matrix {
    return matrix.map((row) => row.map((value) => multiply(scalar, value)));
}

export function traceMatrix(matrix: Matrix): Rational {
    assertSquare(matrix);
    return matrix.reduce((sum, row, i) => add(sum, row[i]), ZERO);
}

/**
 * Gauss-Jordan elimination, taking pivots from the first `pivotColumns` columns.
 * `determinant` is only meaningful for a square pivot block.
 */
function reduce(matrix: Matrix, pivotColumns = matrix[0].length) {
    const reduced = matrix.map((row) => [...row]);
    let rank = 0;
    let determinant = ONE;

    for (let col = 0; col < pivotColumns && rank < reduced.length; col++) {
        const found = reduced.findIndex((row, i) => i >= rank && row[col].num !== 0n);
        if (found === -1) continue;
        if (found !== rank) {
            [reduced[rank], reduced[found]] = [reduced[found], reduced[rank]];
            determinant = multiply(determinant, rational(-1n));
        }
        const pivot = reduced[rank][col];
        determinant = multiply(determinant, pivot);
        reduced[rank] = reduced[rank].map((value) => divide(value, pivot));

        for (let i = 0; i < reduced.length; i++) {
            const factor = reduced[i][col];
            if (i === rank || factor.num === 0n) continue;
            reduced[i] = reduced[i].map((value, j) =>
                subtract(value, multiply(factor, reduced[rank][j]))
            );
        }
        rank++;
    }

    return { reduced, rank, determinant: rank === reduced.length ? determinant : ZERO };
}

export const reducedRowEchelon = (matrix: Matrix) => reduce(matrix).reduced;
export const rankMatrix = (matrix: Matrix) => rational(BigInt(reduce(matrix).rank));

export function determinant(matrix: Matrix): Rational {
    assertSquare(matrix);
    return reduce(matrix).determinant;
}

export function inverseMatrix(matrix: Matrix): Matrix {
    assertSquare(matrix);
    const size = matrix.length;
    const identity = identityMatrix(size);
    const augmented = matrix.map((row, i) => [...row, ...identity[i]]);
    const { reduced, rank } = reduce(augmented, size);
    if (rank < size) throw new Error('Matrix is not invertible (determinant = 0)');
    return reduced.map((row) => row.slice(size));
}

const integerProduct = (a: bigint[][], b: bigint[][]) =>
    a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0n)));

export function matrixPower(matrix: Matrix, n: number): Matrix {
    assertSquare(matrix);
    if (!Number.isInteger(n) || Math.abs(n) > MAX_POWER) {
        throw new Error(`The power must be a whole number from -${MAX_POWER} to ${MAX_POWER}.`);
    }
    const source = n < 0 ? inverseMatrix(matrix) : matrix;
    // Multiply integers over one common denominator: reducing fractions at every step
    // freezes the page for high powers.
    const denominator = source
        .flat()
        .reduce((lcm, { den }) => (lcm / gcd(lcm, den)) * den, 1n);
    let base = source.map((row) => row.map(({ num, den }) => num * (denominator / den)));
    let result: bigint[][] = matrix.map((row, i) => row.map((_, j) => (i === j ? 1n : 0n)));

    for (let exponent = Math.abs(n); exponent > 0; exponent = Math.floor(exponent / 2)) {
        if (exponent % 2 === 1) result = integerProduct(result, base);
        if (exponent > 1) base = integerProduct(base, base);
    }

    const scale = denominator ** BigInt(Math.abs(n));
    return result.map((row) => row.map((value) => rational(value, scale)));
}

/** Splits text copied from a spreadsheet or typed as rows into cell strings. */
export function splitPastedMatrix(text: string): string[][] {
    // With tabs or semicolons between cells, a comma is a decimal mark.
    const isTable = /[\t;]/.test(text);
    return text
        .split(/\r\n|\r|\n/)
        .filter((line) => line.trim() !== '')
        .map((line) => (isTable ? line.split(/[\t;]/) : line.trim().split(/[\s,]+/)))
        .map((row) => row.map((cell) => cell.trim()));
}
