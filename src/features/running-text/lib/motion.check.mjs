import assert from 'node:assert/strict';
import { BLINK_SECONDS, clampFlashInterval, hasFlashing, marqueeX, travelPx } from './motion.ts';

// No setting may flash more than three times a second.
assert.ok(1000 / (2 * clampFlashInterval(1)) <= 3);
assert.ok(Object.values(BLINK_SECONDS).every((seconds) => 1 / seconds <= 3));
assert.equal(clampFlashInterval(900), 900);

const off = { backgroundMode: 'solid', strobeMode: 'off', splitSwap: true, blinkMode: 'off' };
assert.equal(hasFlashing(off), false);
assert.equal(hasFlashing({ ...off, backgroundMode: 'split' }), true);

// Devices sharing a start time agree on the position; before the start the text waits off screen.
assert.equal(travelPx(2, -500), 0);
assert.equal(travelPx(2, 3_000), 300);
assert.equal(marqueeX(0, 800, 200, 'left'), 800);
assert.equal(marqueeX(1_300, 800, 200, 'left'), 500);
assert.equal(marqueeX(300, 800, 200, 'right'), 100);
console.log('motion ok');
