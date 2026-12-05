'use client';

import { useState, useMemo, useCallback } from 'react';
import type { TimeCalculatorMode, TimeDifference, TimeUnit, TimeOperation, TimeAddSubtractResult } from '../types';
import { parseTimeInput, calculateTimeDifference, addSubtractTime } from '../lib/time-utils';

interface UseTimeCalculatorReturn {
    mode: TimeCalculatorMode;
    setMode: (mode: TimeCalculatorMode) => void;

    // Difference mode
    startTimeStr: string;
    setStartTimeStr: (v: string) => void;
    endTimeStr: string;
    setEndTimeStr: (v: string) => void;
    timeDifference: TimeDifference | null;
    differenceError: string | null;
    isDifferenceCalculated: boolean;

    // Add/Subtract mode
    baseTimeStr: string;
    setBaseTimeStr: (v: string) => void;
    amount: string;
    setAmount: (v: string) => void;
    unit: TimeUnit;
    setUnit: (v: TimeUnit) => void;
    operation: TimeOperation;
    setOperation: (v: TimeOperation) => void;
    addSubtractResult: TimeAddSubtractResult | null;
    addSubtractError: string | null;
    isAddSubtractCalculated: boolean;

    resetAll: () => void;
    setNow: (target: 'start' | 'end' | 'base') => void;
}

// A fixed default: the current time would differ between the prerendered page and the browser.
const DEFAULT_BASE_TIME = '09:00:00';
const DEFAULT_AMOUNT = '30';
const MAX_AMOUNT = 1_000_000_000;

function getNowStr(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
}

export function useTimeCalculator(): UseTimeCalculatorReturn {
    const [mode, setMode] = useState<TimeCalculatorMode>('difference');

    // Difference mode
    const [startTimeStr, setStartTimeStr] = useState<string>('');
    const [endTimeStr, setEndTimeStr] = useState<string>('');

    // Add/Subtract mode
    const [baseTimeStr, setBaseTimeStr] = useState<string>(DEFAULT_BASE_TIME);
    const [amount, setAmount] = useState<string>(DEFAULT_AMOUNT);
    const [unit, setUnit] = useState<TimeUnit>('minutes');
    const [operation, setOperation] = useState<TimeOperation>('add');

    const { timeDifference, differenceError } = useMemo(() => {
        if (!startTimeStr || !endTimeStr) {
            return { timeDifference: null, differenceError: null };
        }

        const start = parseTimeInput(startTimeStr);
        const end = parseTimeInput(endTimeStr);

        if (!start || !end) {
            return { timeDifference: null, differenceError: 'Please enter valid times in HH:MM or HH:MM:SS format.' };
        }

        return { timeDifference: calculateTimeDifference(start, end), differenceError: null };
    }, [startTimeStr, endTimeStr]);

    const { addSubtractResult, addSubtractError } = useMemo(() => {
        if (!baseTimeStr) {
            return { addSubtractResult: null, addSubtractError: null };
        }

        const base = parseTimeInput(baseTimeStr);

        if (!base) {
            return {
                addSubtractResult: null,
                addSubtractError: 'Please enter a valid time in HH:MM or HH:MM:SS format.',
            };
        }

        const value = amount.trim() === '' ? Number.NaN : Number(amount);

        if (!(value >= 0 && value <= MAX_AMOUNT)) {
            return {
                addSubtractResult: null,
                addSubtractError: 'Enter an amount between 0 and 1,000,000,000.',
            };
        }

        return { addSubtractResult: addSubtractTime(base, value, unit, operation), addSubtractError: null };
    }, [baseTimeStr, amount, unit, operation]);

    const isDifferenceCalculated = timeDifference !== null;
    const isAddSubtractCalculated = addSubtractResult !== null;

    const resetAll = useCallback(() => {
        setStartTimeStr('');
        setEndTimeStr('');
        setBaseTimeStr(DEFAULT_BASE_TIME);
        setAmount(DEFAULT_AMOUNT);
        setUnit('minutes');
        setOperation('add');
    }, []);

    const setNow = useCallback((target: 'start' | 'end' | 'base') => {
        const now = getNowStr();
        if (target === 'start') setStartTimeStr(now);
        else if (target === 'end') setEndTimeStr(now);
        else setBaseTimeStr(now);
    }, []);

    return {
        mode,
        setMode,
        startTimeStr,
        setStartTimeStr,
        endTimeStr,
        setEndTimeStr,
        timeDifference,
        differenceError,
        isDifferenceCalculated,
        baseTimeStr,
        setBaseTimeStr,
        amount,
        setAmount,
        unit,
        setUnit,
        operation,
        setOperation,
        addSubtractResult,
        addSubtractError,
        isAddSubtractCalculated,
        resetAll,
        setNow,
    };
}
