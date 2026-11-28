import assert from 'node:assert/strict';
import { formatClock, pauseTimer, remainingMs, startTimer, tickTimer } from './countdown.ts';

const idle = { status: 'idle', endAt: null, remainingMs: 0, totalMs: 0 };
const countdown = { config: { mode: 'countdown', duration: 60 }, session: idle };

// Pause and resume keep the exact remainder, however long the pause or the gap between ticks.
const paused = pauseTimer(startTimer(countdown, 1_000), 11_500);
assert.equal(remainingMs(paused, 999_999), 49_500);
const resumed = startTimer(paused, 100_000);
assert.equal(remainingMs(resumed, 110_000), 39_500);
assert.equal(resumed.session.totalMs, 60_000);
assert.equal(tickTimer(resumed, 149_499), resumed);
assert.equal(tickTimer(resumed, 900_000).session.status, 'done');

const target = new Date(2026, 0, 1, 12, 0).getTime();
const deadline = { config: { mode: 'deadline', deadline: '2026-01-01T12:00' }, session: idle };
assert.equal(remainingMs(startTimer(deadline, target - 5_000), target - 2_000), 2_000);
assert.equal(startTimer(deadline, target + 1), deadline);
assert.equal(pauseTimer(startTimer(deadline, target - 5_000), target - 1).session.status, 'running');

assert.equal(formatClock(59), '00:59');
assert.equal(formatClock(3_661), '01:01:01');
console.log('countdown ok');
