// Run: npx jiti src/features/time-calculator/lib/time-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { addSubtractTime, calculateTimeDifference, parseTimeInput } from './time-utils';

const time = (value: string) => {
    const parsed = parseTimeInput(value);
    assert.ok(parsed, value);
    return parsed;
};
for (const bad of ['', '5', '5:', ':30', '10:60', '10:00:60', '1.5:00', '1e1:00', '-1:00', '1:2:3:4']) {
    assert.equal(parseTimeInput(bad), null, bad);
}

const night = calculateTimeDifference(time('22:00'), time('06:30'));
assert.equal(night.formatted, '-15:30:00');
assert.equal(night.overnight, '08:30:00');
assert.equal(calculateTimeDifference(time('00:00'), time('23:59:59')).overnight, null);
assert.equal(calculateTimeDifference(time('30:00'), time('06:00')).overnight, null);

const shift = (base: string, amount: number, operation: 'add' | 'subtract') => {
    const { formatted, dayOffset } = addSubtractTime(time(base), amount, 'hours', operation);
    return [formatted, dayOffset];
};
assert.deepEqual(shift('01:00', 2, 'subtract'), ['23:00:00', -1]);
assert.deepEqual(shift('00:00', 24, 'subtract'), ['00:00:00', -1]);
assert.deepEqual(shift('23:00', 1, 'add'), ['00:00:00', 1]);
assert.deepEqual(shift('23:00', 49, 'add'), ['00:00:00', 3]);
assert.deepEqual(shift('00:00', 1.1, 'add'), ['01:06:00', 0]);

console.log('time-utils ok');
