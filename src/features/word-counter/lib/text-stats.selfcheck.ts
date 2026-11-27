// Run: npx jiti src/features/word-counter/lib/text-stats.selfcheck.ts
import assert from 'node:assert/strict';
import { computeStats, computeTopWords, countCharacters, countWords } from './text-stats';

assert.equal(countWords("Don't stop — e-mail me, it's 3.14!"), 6);
assert.equal(countWords('# - | ```'), 0);
assert.ok(countWords('我喜欢学习中文') >= 3);
assert.equal(countCharacters('a👨‍👩‍👧é'), 3);

const stats = computeStats('Hi there. Bye\n\n我很好。再见');
assert.equal(stats.sentences, 4);
assert.equal(stats.paragraphs, 2);
assert.equal(stats.lines, 3);
assert.equal(computeStats('word '.repeat(399)).readingTime, '2 min');
assert.equal(computeStats('  \n ').sentences, 0);
assert.equal(computeStats(`Pi is 3.14${'.'.repeat(100_000)}x`).sentences, 1);
assert.equal(computeTopWords('Café café cafe', 1)[0].word, 'café');

console.log('text-stats ok');
