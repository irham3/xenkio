'use client';

import { useState, useCallback } from 'react';
import type { BmiResult, BmiUnit, WeightGoal } from '../types';
import {
    calculateBmi,
    getBmiResult,
    cmToMeters,
    cmToFeetInches,
    lbsToKg,
    kgToLbs,
    inchesToCm,
    getHealthyWeightRange,
    getMeasurementError,
    getWeightGoal,
} from '../lib/bmi-utils';

interface UseBmiCalculatorReturn {
    unit: BmiUnit;
    setUnit: (unit: BmiUnit) => void;
    heightCm: string;
    setHeightCm: (v: string) => void;
    heightFt: string;
    setHeightFt: (v: string) => void;
    heightIn: string;
    setHeightIn: (v: string) => void;
    weight: string;
    setWeight: (v: string) => void;
    result: BmiResult | null;
    healthyWeightRange: { min: number; max: number } | null;
    weightGoal: WeightGoal | null;
    error: string | null;
    reset: () => void;
}

const EMPTY = { result: null, healthyWeightRange: null, weightGoal: null, error: null };

function toHeightCm(unit: BmiUnit, cm: string, feet: string, inches: string): number | null {
    if (unit === 'metric') return cm ? Number(cm) : null;
    if (!feet && !inches) return null;
    const ft = Number(feet);
    const rest = Number(inches);
    return ft < 0 || rest < 0 ? NaN : inchesToCm(ft * 12 + rest);
}

function evaluate(heightCm: number | null, weightKg: number | null) {
    if (heightCm === null || weightKg === null) return EMPTY;

    const error = getMeasurementError(heightCm, weightKg);
    if (error) return { ...EMPTY, error };

    const heightM = cmToMeters(heightCm);
    return {
        result: getBmiResult(calculateBmi(weightKg, heightM)),
        healthyWeightRange: getHealthyWeightRange(heightM),
        weightGoal: getWeightGoal(weightKg, heightM),
        error: null,
    };
}

const format = (value: number) => String(Math.round(value * 10) / 10);

export function useBmiCalculator(): UseBmiCalculatorReturn {
    const [unit, setCurrentUnit] = useState<BmiUnit>('metric');
    const [heightCm, setHeightCm] = useState('');
    const [heightFt, setHeightFt] = useState('');
    const [heightIn, setHeightIn] = useState('');
    const [weight, setWeight] = useState('');

    const height = toHeightCm(unit, heightCm, heightFt, heightIn);
    const weightValue = weight ? Number(weight) : null;
    const weightKg = weightValue === null || unit === 'metric' ? weightValue : lbsToKg(weightValue);

    // Switching units converts what is already typed instead of wiping it.
    const setUnit = (next: BmiUnit) => {
        if (next === unit) return;
        if (next === 'metric') {
            setHeightCm(height !== null && height > 0 ? format(height) : '');
        } else {
            const converted = height !== null && height > 0 ? cmToFeetInches(height) : null;
            setHeightFt(converted ? String(converted.feet) : '');
            setHeightIn(converted ? String(converted.inches) : '');
        }
        if (weightValue !== null && weightValue > 0) {
            setWeight(format(next === 'metric' ? lbsToKg(weightValue) : kgToLbs(weightValue)));
        }
        setCurrentUnit(next);
    };

    const reset = useCallback(() => {
        setHeightCm('');
        setHeightFt('');
        setHeightIn('');
        setWeight('');
    }, []);

    return {
        unit,
        setUnit,
        heightCm,
        setHeightCm,
        heightFt,
        setHeightFt,
        heightIn,
        setHeightIn,
        weight,
        setWeight,
        ...evaluate(height, weightKg),
        reset,
    };
}
