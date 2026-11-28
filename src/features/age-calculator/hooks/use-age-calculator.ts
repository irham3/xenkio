'use client';

import { useState, useCallback, useSyncExternalStore } from 'react';
import type { AgeDetails } from '../types';
import { parseDateString, getTodayString, calculateAgeDetails } from '../lib/age-utils';

const MIN_BIRTH_DATE = '1900-01-01';

const subscribe = () => () => {};
// Empty during the static build, so the exported HTML never carries a stale "today".
const getServerToday = () => '';

interface UseAgeCalculatorReturn {
    today: string;
    birthDateStr: string;
    setBirthDateStr: (date: string) => void;
    asOfStr: string;
    setAsOfStr: (date: string) => void;
    ageDetails: AgeDetails | null;
    error: string | null;
    reset: () => void;
}

function evaluate(birthDateStr: string, asOfStr: string) {
    if (!birthDateStr || !asOfStr) return { ageDetails: null, error: null };

    const birthDate = parseDateString(birthDateStr);
    const asOf = parseDateString(asOfStr);
    if (!birthDate || !asOf) return { ageDetails: null, error: 'Please enter a valid date.' };
    if (birthDateStr < MIN_BIRTH_DATE) {
        return { ageDetails: null, error: 'Birth date cannot be before 1900.' };
    }
    if (birthDate > asOf) {
        return { ageDetails: null, error: 'Birth date cannot be after the "Age on" date.' };
    }
    return { ageDetails: calculateAgeDetails(birthDate, asOf), error: null };
}

export function useAgeCalculator(): UseAgeCalculatorReturn {
    const [birthDateStr, setBirthDateStr] = useState('');
    // null means "follow today"
    const [customAsOf, setCustomAsOf] = useState<string | null>(null);
    const today = useSyncExternalStore(subscribe, getTodayString, getServerToday);
    const asOfStr = customAsOf ?? today;

    const reset = useCallback(() => {
        setBirthDateStr('');
        setCustomAsOf(null);
    }, []);

    return {
        today,
        birthDateStr,
        setBirthDateStr,
        asOfStr,
        setAsOfStr: setCustomAsOf,
        ...evaluate(birthDateStr, asOfStr),
        reset,
    };
}
