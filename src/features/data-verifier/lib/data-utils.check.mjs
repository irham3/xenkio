import assert from 'node:assert/strict';
import { compareData, applyFixes, undoChange, guessKeys, guessMappings } from './data-utils.ts';

const sources = [
    {
        id: 's1',
        name: 'Master',
        headers: ['id', 'name'],
        rows: [
            { id: '1', name: 'Ana' },
            { id: '2', name: 'Budi' },
            { id: '4', name: 'Dewi' },
            { id: '5', name: 'Eka' },
            { id: '5', name: 'Eko' },
        ],
        sourceKey: 'id',
        targetKey: 'id',
    },
];
const project = {
    targetHeaders: ['id', 'name'],
    targetRows: [
        { id: ' 1 ', name: 'ana' },
        { id: '2', name: 'Budy' },
        { id: '3', name: 'Cici' },
        { id: '', name: 'x' },
        { id: '5', name: 'Eka' },
    ],
    sources,
    columnMappings: [{ sourceId: 's1', sourceColumn: 'name', targetColumn: 'name', matchType: 'exact' }],
    checkDuplicates: true,
    duplicateKey: 'id',
    caseSensitive: false,
    ignoreWhitespace: true,
    auditLog: [],
};

const rows = compareData(project);
assert.deepEqual(
    rows.map((r) => r.status),
    ['identical', 'mismatch', 'missing_in_source', 'missing_in_source', 'duplicate', 'missing_in_target'],
);
assert.equal(rows.at(-1).label, '4');
assert.equal(compareData({ ...project, caseSensitive: true })[0].status, 'mismatch');
assert.equal(compareData({ ...project, ignoreWhitespace: false })[0].status, 'missing_in_source');

// fixing never touches rows without a source record; undo restores the exact old value
const fixed = applyFixes(project, rows, 1);
assert.equal(fixed.targetRows[1].name, 'Budi');
assert.equal(fixed.targetRows[2].name, 'Cici');
assert.equal(fixed.auditLog.length, 1);
assert.equal(compareData(fixed)[1].status, 'identical');
assert.deepEqual(undoChange(fixed, 0).targetRows, project.targetRows);

assert.deepEqual(guessKeys(['Paid', 'Customer ID'], ['customer id', 'paid']), {
    targetKey: 'Customer ID',
    sourceKey: 'customer id',
});
assert.deepEqual(
    guessMappings(project).map((m) => m.targetColumn),
    ['name'],
);
console.log('data-utils ok');
