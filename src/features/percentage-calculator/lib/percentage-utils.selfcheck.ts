// Run: npx jiti src/features/percentage-calculator/lib/percentage-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { formatNumber, parseNumber } from './percentage-utils';

for (const [text, value] of [
    ['1,234.5', 1234.5],
    ['1,000', 1000],
    ['8,5', 8.5],
    ['−12', -12],
    ['.5', 0.5],
    ['5.', 5],
    ['1e5', 100000],
    [' 1 000 ', 1000],
] as const) {
    assert.equal(parseNumber(text), value, text);
}
for (const bad of ['', '-', '.', '1,2,3', '1.2.3', 'abc', '0x10', 'Infinity', '1e999']) {
    assert.ok(Number.isNaN(parseNumber(bad)), bad);
}

assert.equal(formatNumber(0.00001234), '0.00001234');
assert.equal(formatNumber(0.1 + 0.2), '0.3');
assert.equal(formatNumber(1234567.891011), '1,234,567.891');
assert.equal(formatNumber(-0), '0');
assert.equal(formatNumber(Number.NaN), 'Not available');

console.log('percentage-utils ok');
