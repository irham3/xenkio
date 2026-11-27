import assert from 'node:assert/strict';
import {
    determinant, formatNum, inverseMatrix, matrixPower, multiplyMatrices, parseEntry,
    rankMatrix, splitPastedMatrix, traceMatrix,
} from './matrix-utils.ts';

const matrix = (rows) => rows.map((row) => row.map((v) => parseEntry(String(v))));
const show = (m, fraction) => m.map((row) => row.map((v) => formatNum(v, fraction)));

const singular = matrix([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
assert.equal(formatNum(determinant(singular)), '0');
assert.equal(formatNum(rankMatrix(singular)), '2');
assert.throws(() => inverseMatrix(singular), /not invertible/);

// 0.1 * 0.6 - 0.2 * 0.3 is 0 exactly but not in floating point.
assert.equal(formatNum(determinant(matrix([[0.1, 0.2], [0.3, 0.6]]))), '0');
// Tiny but invertible.
assert.equal(formatNum(determinant(matrix([['1e10', 0], [0, '1e-10']]))), '1');
assert.equal(formatNum(determinant(matrix([[0, 1], [1, 0]]))), '-1');
assert.equal(formatNum(determinant(matrix([[-3]]))), '-3');

const a = matrix([[4, 7], [2, 6]]);
assert.deepEqual(show(inverseMatrix(a)), [['0.6', '-0.7'], ['-0.2', '0.4']]);
assert.deepEqual(show(inverseMatrix(a), true), [['3/5', '-7/10'], ['-1/5', '2/5']]);
assert.deepEqual(show(multiplyMatrices(a, inverseMatrix(a))), [['1', '0'], ['0', '1']]);
assert.deepEqual(show(matrixPower(a, 0)), [['1', '0'], ['0', '1']]);
assert.deepEqual(show(matrixPower(a, 2)), [['30', '70'], ['20', '50']]);
assert.deepEqual(show(matrixPower(a, -1)), show(inverseMatrix(a)));
assert.throws(() => matrixPower(a, 1.5), /whole number/);
assert.throws(() => multiplyMatrices(a, singular), /must match/);
assert.throws(() => traceMatrix(matrix([[1, 2]])), /square/);

for (const [text, expected] of [['', '0'], ['-0', '0'], ['2,5', '2.5'], ['-1/3', '-0.3333333333'], ['1e400', '1e400']]) {
    assert.equal(formatNum(parseEntry(text)), expected, text);
}
for (const text of ['-', '1/0', '1/2/3', 'abc', '1e', '.']) assert.equal(parseEntry(text), null, text);

assert.deepEqual(splitPastedMatrix('1\t2\n3\t4\n'), [['1', '2'], ['3', '4']]);
assert.deepEqual(splitPastedMatrix('1, 2\n3 4'), [['1', '2'], ['3', '4']]);
console.log('matrix-utils ok');
