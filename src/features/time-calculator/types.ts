export type TimeCalculatorMode = 'difference' | 'add-subtract';

export type TimeUnit = 'hours' | 'minutes' | 'seconds';

export type TimeOperation = 'add' | 'subtract';

export interface TimeInput {
    hours: number;
    minutes: number;
    seconds: number;
}

export interface TimeDifference {
    hours: number;
    minutes: number;
    seconds: number;
    totalSeconds: number;
    totalMinutes: number;
    totalHours: number;
    isNegative: boolean;
    formatted: string;
    /** Duration if the end time is on the next day; null when the end is not before the start. */
    overnight: string | null;
}

export interface TimeAddSubtractResult {
    result: TimeInput;
    formatted: string;
    /** Days relative to the base time: 1 is the next day, -1 the previous day. */
    dayOffset: number;
}
