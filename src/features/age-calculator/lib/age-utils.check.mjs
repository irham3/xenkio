import assert from 'node:assert/strict';
import {
    parseDateString as d,
    calculateAge,
    calculateAgeDetails,
} from './age-utils.ts';

const age = (a, b) => Object.values(calculateAge(d(a), d(b)));

assert.equal(d('2023-02-30'), null);
assert.equal(d(''), null);
assert.deepEqual(age('2000-01-31', '2000-03-01'), [0, 1, 1]);
assert.deepEqual(age('2000-02-29', '2001-02-28'), [1, 0, 0]);
assert.deepEqual(age('2000-02-29', '2004-02-28'), [3, 11, 30]);

const birthday = calculateAgeDetails(d('1990-06-15'), d('2026-06-15'));
assert.equal(birthday.daysUntilBirthday, 0);
assert.equal(birthday.turningAge, 36);
assert.equal(calculateAgeDetails(d('1990-06-15'), d('2026-06-14')).daysUntilBirthday, 1);
assert.equal(calculateAgeDetails(d('2026-03-01'), d('2026-04-01')).totalDays, 31);
assert.equal(calculateAgeDetails(d('2026-01-01'), d('2026-01-01')).turningAge, 1);

console.log('age-utils ok');
