import assert from 'node:assert/strict';
import {
    parseDateString as d,
    toDateString,
    calculateDateDifference as diff,
    addToDate,
    getDayOfYear,
    getWeekNumber,
} from './date-utils.ts';

const add = (date, n, unit) => toDateString(addToDate(d(date), n, unit));

assert.equal(d('2025-02-29'), null);
assert.equal(add('2025-01-31', 1, 'months'), '2025-02-28');
assert.equal(add('2024-02-29', 1, 'years'), '2025-02-28');
assert.equal(add('2024-03-31', -1, 'months'), '2024-02-29');
assert.equal(add('2026-07-03', 1, 'weekdays'), '2026-07-06');
assert.equal(add('2026-07-06', -1, 'weekdays'), '2026-07-03');
assert.equal(addToDate(d('9999-12-31'), 1, 'days'), null);

// Spans both European and US daylight saving changes.
assert.equal(diff(d('2026-03-01'), d('2026-04-01')).totalDays, 31);
const monthEnd = diff(d('2025-03-01'), d('2025-01-31'));
assert.deepEqual([monthEnd.months, monthEnd.days], [1, 1]);
const week = diff(d('2026-07-06'), d('2026-07-13'));
assert.deepEqual([week.weekdaysOnly, week.weekendsOnly], [5, 2]);
const inclusive = diff(d('2026-07-06'), d('2026-07-06'), true);
assert.deepEqual([inclusive.totalDays, inclusive.weekdaysOnly], [1, 1]);

assert.equal(getDayOfYear(d('2024-12-31')), 366);
assert.equal(getWeekNumber(d('2021-01-03')), 53);
assert.equal(getWeekNumber(d('2024-12-30')), 1);

console.log('date-utils ok');
