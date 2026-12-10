import assert from 'node:assert/strict';
import { updateRows, undoLast, nextIndexAfter, exportMatrix, formatWarning } from './review.ts';

const row = (index, status = 'unchecked') => ({
    id: `r${index}`,
    index,
    value: `v${index}`,
    status,
    comment: '',
    timeSpentMs: 0,
});
const start = { headers: null, rows: [row(0), row(1, 'invalid'), row(2)], currentIndex: 0, history: [] };

// one undo reverts a whole bulk action but keeps timing
const bulk = updateRows(start, (r) => r.status === 'unchecked', { status: 'valid' });
const timed = { ...bulk, rows: bulk.rows.map((r) => ({ ...r, timeSpentMs: 5 })) };
const undone = undoLast(timed);
assert.deepEqual(
    undone.rows.map((r) => [r.status, r.timeSpentMs]),
    [
        ['unchecked', 5],
        ['invalid', 5],
        ['unchecked', 5],
    ],
);

assert.equal(nextIndexAfter(start.rows, 0), 2);
assert.equal(nextIndexAfter(start.rows, 2), 0);

assert.deepEqual(exportMatrix({ headers: ['a', 'b'], rows: [{ ...row(0), cells: ['1', '2'] }] })[1], [
    '1',
    '2',
    'unchecked',
    '',
    '0',
]);

assert.equal(formatWarning('John Doe - john@example.com'), null);
assert.equal(formatWarning('Follow @john, see https://example.com/a.'), null);
assert.equal(formatWarning('Edward Kim - edward@'), 'Possible invalid email address');
assert.equal(formatWarning('Jane - jane.smith@mail'), 'Possible invalid email address');
assert.equal(formatWarning('www.example'), 'Possible invalid URL');
console.log('review ok');
