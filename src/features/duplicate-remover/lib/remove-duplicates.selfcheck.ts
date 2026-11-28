// Run: npx jiti src/features/duplicate-remover/lib/remove-duplicates.selfcheck.ts
import assert from 'node:assert/strict';
import { removeDuplicates, type DedupeOptions } from './remove-duplicates';

const options: DedupeOptions = {
  caseSensitive: false,
  trimWhitespace: true,
  removeEmptyLines: true,
  sortOutput: false,
};

assert.deepEqual(removeDuplicates('b\r\n a\r\n\r\nB\r\na \r\n', options), {
  output: 'b\na\n',
  totalLines: 5,
  uniqueLines: 2,
  duplicatesRemoved: 2,
  emptyRemoved: 1,
});
assert.equal(removeDuplicates('é\né', options).uniqueLines, 1);
assert.equal(removeDuplicates('10\n9\n10', { ...options, sortOutput: true }).output, '9\n10');
assert.equal(removeDuplicates('', options).totalLines, 0);

console.log('remove-duplicates ok');
