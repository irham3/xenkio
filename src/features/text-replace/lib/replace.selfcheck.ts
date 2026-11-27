// Run: npx jiti src/features/text-replace/lib/replace.selfcheck.ts
import assert from 'node:assert/strict';
import { performReplace, type ReplaceRequest } from './replace';

const base: ReplaceRequest = {
  text: '',
  search: '',
  replacement: '',
  useRegex: false,
  caseSensitive: true,
  replaceAll: true,
};
const run = (change: Partial<ReplaceRequest>) => performReplace({ ...base, ...change });

assert.deepEqual(run({ text: 'a.b a.b axb', search: 'a.b', replacement: '$& $1' }), {
  ok: true, result: '$& $1 $& $1 axb', count: 2,
});
// Lowercasing "İ" changes its length; indexes must not drift.
assert.deepEqual(run({ text: 'İİ Cat cat', search: 'CAT', replacement: 'dog', caseSensitive: false }), {
  ok: true, result: 'İİ dog dog', count: 2,
});
assert.deepEqual(run({ text: 'a-1\na-2', search: '^a\\-(\\d)$', replacement: '$1\\t', useRegex: true }), {
  ok: true, result: '1\t\n2\t', count: 2,
});
assert.deepEqual(run({ text: 'xx', search: 'x', replacement: 'y', replaceAll: false }), { ok: true, result: 'yx', count: 1 });
assert.deepEqual(run({ text: 'é1', search: '\\p{L}', useRegex: true }), { ok: true, result: '1', count: 1 });
assert.equal(run({ text: 'a', search: '(', useRegex: true }).ok, false);

console.log('replace ok');
