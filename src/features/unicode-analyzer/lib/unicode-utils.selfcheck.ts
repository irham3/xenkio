// Run: npx jiti src/features/unicode-analyzer/lib/unicode-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { MAX_ANALYZED_CODE_POINTS, analyzeText, getDisplayChar } from './unicode-utils';

const blocks = analyzeText('Aạក⠀😀').chars.map((c) => c.block);
assert.deepEqual(blocks, ['Basic Latin', 'Latin Extended Additional', 'Khmer', 'Braille Patterns', 'Emoticons']);

const plain = analyzeText('a b\r\n\t');
assert.equal(plain.stats.specialCount, 0);

const hidden = analyzeText('​⁦ \uD800').chars;
assert.deepEqual(hidden.map((c) => c.isSpecial), [true, true, true, true]);
assert.deepEqual(hidden[3].utf8Bytes, [0xef, 0xbf, 0xbd]);
assert.equal(hidden[3].categoryCode, 'Cs');

const family = analyzeText('👨‍👩‍👧é');
assert.equal(family.stats.totalCodePoints, 6);
assert.equal(family.stats.graphemeCount, 2);

assert.equal(getDisplayChar('‮').isPlaceholder, true);

const long = analyzeText('😀'.repeat(MAX_ANALYZED_CODE_POINTS + 1));
assert.equal(long.truncated, true);
assert.equal(long.input.length, MAX_ANALYZED_CODE_POINTS * 2);

console.log('unicode-utils ok');
