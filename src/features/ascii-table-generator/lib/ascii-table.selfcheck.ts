// Run: npx jiti src/features/ascii-table-generator/lib/ascii-table.selfcheck.ts
import assert from 'node:assert/strict';
import { detectDelimiter, displayWidth, generateTable, parseTable, type TableOptions } from './ascii-table';

const options: TableOptions = { style: 'ascii', hasHeader: true, rowSeparators: false, align: 'auto', maxColumnWidth: 8 };
const table = (text: string, overrides: Partial<TableOptions> = {}) =>
  generateTable(parseTable(text, 'auto', true), { ...options, ...overrides });

assert.equal(table('a,n\nb,10'), '+-----+-----+\n| a   |   n |\n+-----+-----+\n| b   |  10 |\n+-----+-----+');
assert.equal(table('a,n\nb,10', { style: 'unicode' }).split('\n')[0], '┌─────┬─────┐');
assert.equal(table('a,n\nx|y,10', { style: 'markdown', align: 'center' }), '|  a   |  n  |\n| :--: | :-: |\n| x\\|y | 10  |');

for (const [text, width] of [['abc', 3], ['漢字', 4], ['é', 1], ['👨‍👩‍👧', 2], ['🇮🇩', 2], ['한', 2]] as const) {
  assert.equal(displayWidth(text), width, text);
}
// Every line of a table with wide characters and wrapping is equally wide.
const wide = table('name,note\n漢字漢字漢字,👨‍👩‍👧 café verylongunbrokenword');
assert.equal(new Set(wide.split('\n').map(displayWidth)).size, 1, wide);
// A word that ends exactly at the limit stays on its line.
assert.ok(table('h\nabcd efg hi').includes('| abcd efg |'));

assert.deepEqual(parseTable('a,b\n5" pipe,"x, ""y"""', 'auto', true)[1], ['5" pipe', 'x, "y"']);
assert.deepEqual(parseTable('| a | b |\n|---|:--:|\n|   | 2 |', 'auto', true), [['a', 'b'], ['', '2']]);
assert.equal(table(table('a,b\n1,2')), table('a,b\n1,2'));
assert.equal(detectDelimiter('Name,Notes\nA,x; y; z; w'), ',');
assert.equal(detectDelimiter('a;b\n1,5;2,5'), ';');
assert.equal(parseTable('a\n'.repeat(200_000), ',', true).length, 200_000);

console.log('ascii-table ok');
