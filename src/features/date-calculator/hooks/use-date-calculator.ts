'use client';

import { useState, useMemo, useCallback, useSyncExternalStore } from 'react';
import type {
    DateCalculatorMode,
    DateDifference,
    DateUnit,
    DateOperation,
    DateAddSubtractResult,
} from '../types';
import {
    MAX_AMOUNT,
    parseDateString,
    getTodayString,
    calculateDateDifference,
    addToDate,
    getDateAddSubtractResult,
} from '../lib/date-utils';

const subscribe = () => () => {};
// Empty during the static build, so the exported HTML never carries a stale "today".
const getServerToday = () => '';

export interface UseDateCalculatorReturn {
    today: string;
    mode: DateCalculatorMode;
    setMode: (mode: DateCalculatorMode) => void;

    // Difference mode
    startDateStr: string;
    setStartDateStr: (date: string) => void;
    endDateStr: string;
    setEndDateStr: (date: string) => void;
    includeEnd: boolean;
    setIncludeEnd: (includeEnd: boolean) => void;
    dateDifference: DateDifference | null;
    differenceError: string | null;
    isReversed: boolean;

    // Add/Subtract mode
    baseDateStr: string;
    setBaseDateStr: (date: string) => void;
    amount: string;
    setAmount: (amount: string) => void;
    unit: DateUnit;
    setUnit: (unit: DateUnit) => void;
    operation: DateOperation;
    setOperation: (operation: DateOperation) => void;
    addSubtractResult: DateAddSubtractResult | null;
    addSubtractError: string | null;

    resetAll: () => void;
    setToday: (target: 'start' | 'end' | 'base') => void;
}

interface AddSubtractOutcome {
    addSubtractResult: DateAddSubtractResult | null;
    addSubtractError: string | null;
}

function evaluateAddSubtract(
    baseDateStr: string,
    amount: string,
    unit: DateUnit,
    operation: DateOperation
): AddSubtractOutcome {
    const fail = (addSubtractError: string | null) => ({ addSubtractResult: null, addSubtractError });
    if (!baseDateStr || !amount) return fail(null);

    const base = parseDateString(baseDateStr);
    if (!base) return fail('Please enter a valid date.');

    const count = Number(amount);
    if (!Number.isInteger(count) || count < 0 || count > MAX_AMOUNT) {
        return fail(`Amount must be a whole number from 0 to ${MAX_AMOUNT.toLocaleString('en-US')}.`);
    }

    const resultDate = addToDate(base, operation === 'add' ? count : -count, unit);
    if (!resultDate) return fail('The result is outside the years 1 to 9999.');

    return { addSubtractResult: getDateAddSubtractResult(resultDate), addSubtractError: null };
}

export function useDateCalculator(): UseDateCalculatorReturn {
    const [mode, setMode] = useState<DateCalculatorMode>('difference');
    const today = useSyncExternalStore(subscribe, getTodayString, getServerToday);

    // Difference mode state
    const [startDateStr, setStartDateStr] = useState('');
    const [endDateStr, setEndDateStr] = useState('');
    const [includeEnd, setIncludeEnd] = useState(false);

    // Add/Subtract mode state; a null base date means "follow today"
    const [customBase, setCustomBase] = useState<string | null>(null);
    const [amount, setAmount] = useState('30');
    const [unit, setUnit] = useState<DateUnit>('days');
    const [operation, setOperation] = useState<DateOperation>('add');
    const baseDateStr = customBase ?? today;

    const { dateDifference, differenceError, isReversed } = useMemo(() => {
        const empty = { dateDifference: null, differenceError: null, isReversed: false };
        if (!startDateStr || !endDateStr) return empty;

        const start = parseDateString(startDateStr);
        const end = parseDateString(endDateStr);
        if (!start || !end) return { ...empty, differenceError: 'Please enter valid dates.' };

        return {
            ...empty,
            dateDifference: calculateDateDifference(start, end, includeEnd),
            isReversed: start > end,
        };
    }, [startDateStr, endDateStr, includeEnd]);

    const { addSubtractResult, addSubtractError } = useMemo(
        () => evaluateAddSubtract(baseDateStr, amount, unit, operation),
        [baseDateStr, amount, unit, operation]
    );

    const resetAll = useCallback(() => {
        setStartDateStr('');
        setEndDateStr('');
        setIncludeEnd(false);
        setCustomBase(null);
        setAmount('30');
        setUnit('days');
        setOperation('add');
    }, []);

    const setToday = useCallback(
        (target: 'start' | 'end' | 'base') => {
            const setters = { start: setStartDateStr, end: setEndDateStr, base: setCustomBase };
            setters[target](getTodayString());
        },
        []
    );

    return {
        today,
        mode,
        setMode,
        startDateStr,
        setStartDateStr,
        endDateStr,
        setEndDateStr,
        includeEnd,
        setIncludeEnd,
        dateDifference,
        differenceError,
        isReversed,
        baseDateStr,
        setBaseDateStr: setCustomBase,
        amount,
        setAmount,
        unit,
        setUnit,
        operation,
        setOperation,
        addSubtractResult,
        addSubtractError,
        resetAll,
        setToday,
    };
}
