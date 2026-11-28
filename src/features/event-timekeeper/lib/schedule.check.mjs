import assert from 'node:assert/strict';
import { advance, buildSchedule, catchUp, elapsedMs, pause, resume, startAt, switchTo } from './schedule.ts';

const items = [
    { id: 'a', durationMinutes: 10 },
    { id: 'b', durationMinutes: 5 },
    { id: 'c', durationMinutes: 20 },
];
const minutes = (count) => count * 60_000;

// 22 hidden minutes: a and b are over, c has run for 7 and stays on.
const caught = catchUp(startAt('a', 0), items, minutes(22), true);
assert.equal(caught.activeId, 'c');
assert.equal(elapsedMs(caught, 'a', minutes(22)), minutes(10));
assert.equal(elapsedMs(caught, 'c', minutes(22)), minutes(7));
assert.equal(catchUp(caught, items, minutes(90), true), caught);

// Going back to a used-up session does not bounce forward again.
const back = switchTo(caught, 'b', minutes(23));
assert.equal(catchUp(back, items, minutes(30), true), back);

// A 4 minute pause freezes talk time and shows up as delay on later sessions.
const resumed = resume(pause(startAt('a', 0), minutes(3)), minutes(7));
assert.equal(elapsedMs(resumed, 'a', minutes(8)), minutes(4));
const second = advance(resumed, items, minutes(14));
const schedule = buildSchedule(items, '23:55', second, minutes(14));
assert.deepEqual(
    schedule.map((event) => [event.startTime, event.actualStartTime, event.delayMinutes]),
    [['23:55', '23:55', 0], ['00:05', '00:09', 4], ['00:10', '00:14', 4]],
);
assert.equal(advance(switchTo(second, 'c', minutes(15)), items, minutes(16)).status, 'finished');
console.log('schedule ok');
