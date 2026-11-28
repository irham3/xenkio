// Run: npx jiti src/features/text-sorter/lib/sort-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { sortText, type SortOptions } from './sort-utils';

const sort = (input: string, overrides: Partial<SortOptions> = {}) =>
  sortText(input, {
    mode: 'alpha-asc',
    delimiter: 'line',
    caseSensitive: false,
    removeDuplicates: false,
    trimItems: true,
    removeEmpty: true,
    ...overrides,
  }).output;

assert.equal(sort('b\r\na\n'), 'a\nb\n');
assert.equal(sort('b\n\na\n', { removeEmpty: false }), '\na\nb\n');
assert.equal(sort('b\nB\na', { caseSensitive: true }), 'a\nB\nb');
assert.equal(sort('f\né\ne'), 'e\né\nf');
assert.equal(sort('a10\na2', { mode: 'natural-asc' }), 'a2\na10');
assert.equal(sort('x\n1,200\n.5\nitem-3\n-4', { mode: 'numeric-asc' }), '-4\n.5\nitem-3\n1,200\nx');
assert.equal(sort('x\n1\n2', { mode: 'numeric-desc' }), '2\n1\nx');
assert.equal(sort('abc\n👨‍👩‍👧\nab', { mode: 'length-asc' }), '👨‍👩‍👧\nab\nabc');
assert.equal(sort('b, a,b', { delimiter: 'comma', removeDuplicates: true }), 'a, b');
assert.equal(sort('b, a', { delimiter: 'comma', trimItems: false }), ' a,b');

console.log('sort-utils ok');
