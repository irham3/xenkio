import assert from 'node:assert/strict';
import { catchUp, pause, remainingMs, start } from './cycle.ts';

const settings = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakEvery: 2,
    autoStartBreaks: true,
    autoStartPomodoros: true,
};
const idle = { mode: 'pomodoro', status: 'idle', endAt: null, remainingMs: 0, completed: 0, day: '' };
const t0 = new Date(2026, 0, 1, 9, 0).getTime();
const minutes = (count) => count * 60_000;

// Away for 72 minutes: focus, short, focus and long are done, the third focus is 2 minutes in.
const running = start(idle, settings, t0);
const back = catchUp(running, settings, t0 + minutes(72));
assert.deepEqual(back.finished, ['pomodoro', 'shortBreak', 'pomodoro', 'longBreak']);
assert.equal(back.session.mode, 'pomodoro');
assert.equal(back.session.completed, 2);
assert.equal(remainingMs(back.session, settings, t0 + minutes(72)), minutes(23));
assert.equal(catchUp(back.session, settings, t0 + minutes(73)).session, back.session);

// Without auto-start it stops after one phase; after half a day it never chains.
const manual = catchUp(running, { ...settings, autoStartBreaks: false }, t0 + minutes(90));
assert.deepEqual([manual.session.mode, manual.session.status], ['shortBreak', 'idle']);
assert.equal(catchUp(running, settings, t0 + minutes(60 * 24)).finished.length, 1);

const paused = pause(running, settings, t0 + 90_500);
assert.equal(remainingMs(start(paused, settings, t0 + minutes(40)), settings, t0 + minutes(41)), minutes(25) - 150_500);
console.log('cycle ok');
