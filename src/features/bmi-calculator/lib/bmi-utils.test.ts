import { describe, expect, it } from 'vitest';
import {
    calculateBmi,
    cmToFeetInches,
    getBmiCategory,
    getMeasurementError,
    getWeightGoal,
    inchesToCm,
    lbsToKg,
} from './bmi-utils';

describe('bmi utils', () => {
    it('classifies the rounded value with WHO cut-offs', () => {
        expect(getBmiCategory(18.44)).toBe('underweight');
        expect(getBmiCategory(18.46)).toBe('normal');
        expect(getBmiCategory(24.94)).toBe('normal');
        expect(getBmiCategory(24.96)).toBe('overweight');
        expect(getBmiCategory(29.96)).toBe('obese');
        expect(getBmiCategory(40)).toBe('severely-obese');
    });

    it('computes BMI and converts units', () => {
        expect(calculateBmi(lbsToKg(154), inchesToCm(69) / 100).toFixed(1)).toBe('22.7');
        expect(calculateBmi(70, 1.75)).toBeCloseTo(22.857, 3);
        expect(cmToFeetInches(182.85)).toEqual({ feet: 6, inches: 0 });
    });

    it('rejects impossible measurements', () => {
        expect(getMeasurementError(1.75, 70)).not.toBeNull();
        expect(getMeasurementError(175, -1)).not.toBeNull();
        expect(getMeasurementError(Number.NaN, 70)).not.toBeNull();
        expect(getMeasurementError(175, 70)).toBeNull();
    });

    it('gives a weight goal only outside the healthy range', () => {
        expect(getWeightGoal(70, 1.75)).toBeNull();
        expect(getWeightGoal(90, 1.75)?.direction).toBe('lose');
        expect(getWeightGoal(50, 1.75)?.direction).toBe('gain');
    });
});
