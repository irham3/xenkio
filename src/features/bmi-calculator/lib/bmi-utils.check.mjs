import assert from 'node:assert/strict';
import {
    calculateBmi,
    getBmiCategory,
    cmToFeetInches,
    getMeasurementError,
    getWeightGoal,
    lbsToKg,
    inchesToCm,
} from './bmi-utils.ts';

assert.equal(getBmiCategory(18.44), 'underweight');
assert.equal(getBmiCategory(18.46), 'normal');
assert.equal(getBmiCategory(24.94), 'normal');
assert.equal(getBmiCategory(24.96), 'overweight');
assert.equal(getBmiCategory(29.96), 'obese');
assert.equal(getBmiCategory(40), 'severely-obese');

assert.equal(calculateBmi(lbsToKg(154), inchesToCm(69) / 100).toFixed(1), '22.7');
assert.deepEqual(cmToFeetInches(182.85), { feet: 6, inches: 0 });
assert.ok(getMeasurementError(1.75, 70));
assert.ok(getMeasurementError(175, -1));
assert.ok(getMeasurementError(NaN, 70));
assert.equal(getMeasurementError(175, 70), null);

assert.equal(getWeightGoal(70, 1.75), null);
assert.equal(getWeightGoal(90, 1.75).direction, 'lose');
assert.ok(getWeightGoal(50, 1.75).kg > 0);

console.log('bmi-utils ok');
