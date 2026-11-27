import assert from 'node:assert/strict';
import {
    parseGroups, parseList, parseNumbers, parsePairs, parseSetting, parseTable, parseTwoGroups,
} from './parse.ts';

assert.deepEqual(parseNumbers('1, 2.5\n-3  4e1,'), [1, 2.5, -3, 40]);
assert.deepEqual(parseNumbers('Score\n1\n2'), [1, 2]);
assert.deepEqual(parseNumbers('2,5\t3,25\r\n4\t5'), [2.5, 3.25, 4, 5]);
assert.deepEqual(parseNumbers('1;2;3'), [1, 2, 3]);
assert.throws(() => parseNumbers('1 2 x'), /not a number/);
assert.throws(() => parseNumbers('-\n2'), /not a number/);
assert.throws(() => parseNumbers('1,234\t5,678'), /ambiguous/);

// Blank spreadsheet cells are missing values, never zeros.
assert.deepEqual(parseGroups('\t12\t10\n14\t\t11\n13\t16'), [[14, 13], [12, 16], [10, 11]]);
assert.deepEqual(parseTwoGroups('1\t2\n3\t4\n5\t', ''), [[1, 3, 5], [2, 4]]);
assert.deepEqual(parseTwoGroups('1 2', '3 4 5'), [[1, 2], [3, 4, 5]]);
assert.throws(() => parseTwoGroups('1\n2', ''), /both/);

assert.deepEqual(parsePairs('Before\tAfter\n1\t2\n3\t4', ''), [[1, 3], [2, 4]]);
assert.deepEqual(parsePairs('1 3', '2 4'), [[1, 3], [2, 4]]);
assert.throws(() => parsePairs('1\t2\n3\t', ''), /two values/);
assert.throws(() => parsePairs('1\t2\n\t4', ''), /two values/);
assert.throws(() => parsePairs('1 2 3', '1 2'), /same number/);
assert.throws(() => parseList('1,,3'), /missing/);

assert.deepEqual(parseTable('10\t20\t\n30\t40\t'), [[10, 20], [30, 40]]);
assert.throws(() => parseTable('10\t20\n30\t'), /empty cell/);

assert.equal(parseSetting('-1,5', 'μ₀'), -1.5);
assert.throws(() => parseSetting('', 'σ', true), /greater than 0/);
console.log('parse ok');
