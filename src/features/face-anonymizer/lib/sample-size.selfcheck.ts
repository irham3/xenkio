// Run: npx jiti src/features/face-anonymizer/lib/sample-size.selfcheck.ts
import assert from 'node:assert/strict';
import { DEFAULT_BLUR_INTENSITY, DEFAULT_PIXELATE_INTENSITY } from '../constants';
import { sampleSize } from './sample-size';

// A large face keeps no more detail than a small one.
assert.deepEqual(
    sampleSize(2000, 2000, 'blur', DEFAULT_BLUR_INTENSITY),
    sampleSize(200, 200, 'blur', DEFAULT_BLUR_INTENSITY),
);
assert.ok(sampleSize(900, 1200, 'blur', DEFAULT_BLUR_INTENSITY).height <= 8);
assert.ok(sampleSize(900, 1200, 'pixelate', DEFAULT_PIXELATE_INTENSITY).height <= 10);
// Stronger settings keep less, and out of range values stay inside the limits.
assert.equal(sampleSize(300, 300, 'blur', 99).width, 3);
assert.equal(sampleSize(300, 300, 'blur', -5).width, 10);
assert.equal(sampleSize(300, 300, 'pixelate', 99).width, 4);
console.log('sample-size ok');
