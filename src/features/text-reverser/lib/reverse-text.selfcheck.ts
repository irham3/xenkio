// Run: npx jiti src/features/text-reverser/lib/reverse-text.selfcheck.ts
import assert from 'node:assert/strict';
import { applyReversal } from './reverse-text';

assert.equal(applyReversal('ab👨‍👩‍👧🇮🇩é', 'characters'), 'é🇮🇩👨‍👩‍👧ba');
assert.equal(applyReversal('ab cd\nef', 'words'), 'ba dc\nfe');
assert.equal(applyReversal('one  two\nthree', 'word-order'), 'two  one\nthree');
assert.equal(applyReversal('a\nb\n', 'line-order'), 'b\na\n');

console.log('reverse-text ok');
