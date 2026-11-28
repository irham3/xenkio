import assert from 'node:assert/strict';
import { advanceScroll, splitIntoSegments } from './teleprompter-utils.ts';

const scrollFor = (hz) => {
    let position = 0;
    for (let frame = 0; frame < hz * 2; frame++) position = advanceScroll(position, 5, 1000 / hz, 10_000);
    return Math.round(position * 1000) / 1000;
};
assert.equal(scrollFor(60), 144);
assert.equal(scrollFor(120), 144);
// Back from a hidden tab: one capped step, not a jump.
assert.equal(advanceScroll(0, 10, 60_000, 10_000), 14.4);

const script = 'Dr. Lee waited… Then... nothing! Really?? Yes！';
const expected = ['Dr. Lee waited… Then... nothing!', 'Really?? Yes！'];
assert.deepEqual(splitIntoSegments(script, 'sentence'), expected);
assert.deepEqual(splitIntoSegments(script, 'smart'), expected);
console.log('teleprompter ok');
