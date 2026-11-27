// Run: npx jiti src/features/aspect-ratio-calculator/lib/aspect-ratio-utils.selfcheck.ts
import assert from 'node:assert/strict';
import { pairedSide, sanitizeDimension, simplifyRatio } from './aspect-ratio-utils';

assert.deepEqual(simplifyRatio(1920, 1080), [16, 9]);
assert.deepEqual(simplifyRatio(8.5, 11), [17, 22]);
assert.deepEqual(simplifyRatio(2.39, 1), [239, 100]);
assert.equal(pairedSide(1280, 1920, 1080).value, 720);
assert.equal(pairedSide(1001, 1920, 1080).value, 563);
assert.equal(pairedSide(4.25, 8.5, 11).value, 5.5);
assert.equal(pairedSide(1, 1000, 1).value, 1);
assert.equal(sanitizeDimension('1,920'), '1920');
assert.equal(sanitizeDimension('8,5'), '8.5');
assert.equal(sanitizeDimension('1920.'), '1920.');
assert.equal(sanitizeDimension('007px'), '7');
assert.equal(sanitizeDimension('1.2.3'), '1.23');

console.log('aspect-ratio-utils ok');
