import type { TimeInput, TimeDifference, TimeAddSubtractResult, TimeUnit, TimeOperation } from '../types';

const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_UNIT: Record<TimeUnit, number> = { hours: 3600, minutes: 60, seconds: 1 };

export function timeToSeconds(t: TimeInput): number {
    return t.hours * 3600 + t.minutes * 60 + t.seconds;
}

export function secondsToTime(totalSeconds: number): TimeInput {
    const abs = Math.abs(totalSeconds);
    return {
        hours: Math.floor(abs / 3600),
        minutes: Math.floor((abs % 3600) / 60),
        seconds: abs % 60,
    };
}

export function pad(n: number): string {
    return String(n).padStart(2, '0');
}

export function formatTime(t: TimeInput): string {
    return `${pad(t.hours)}:${pad(t.minutes)}:${pad(t.seconds)}`;
}

export function parseTimeInput(value: string): TimeInput | null {
    const match = /^(\d{1,6}):([0-5]?\d)(?::([0-5]?\d))?$/.exec(value.trim());
    if (!match) return null;

    const [, hours, minutes, seconds = '0'] = match;

    return { hours: Number(hours), minutes: Number(minutes), seconds: Number(seconds) };
}

export function calculateTimeDifference(start: TimeInput, end: TimeInput): TimeDifference {
    const startSec = timeToSeconds(start);
    const endSec = timeToSeconds(end);
    const diff = endSec - startSec;
    const isNegative = diff < 0;
    const time = secondsToTime(diff);

    // For two clock times, an earlier end usually means it falls on the following day.
    const isOvernight = isNegative && startSec < SECONDS_PER_DAY;

    return {
        ...time,
        overnight: isOvernight ? formatTime(secondsToTime(diff + SECONDS_PER_DAY)) : null,
        totalSeconds: Math.abs(diff),
        totalMinutes: +(Math.abs(diff) / 60).toFixed(2),
        totalHours: +(Math.abs(diff) / 3600).toFixed(4),
        isNegative,
        formatted: `${isNegative ? '-' : ''}${formatTime(time)}`,
    };
}

export function addSubtractTime(
    base: TimeInput,
    amount: number,
    unit: TimeUnit,
    operation: TimeOperation,
): TimeAddSubtractResult {
    // Rounded to whole seconds so that 1.1 hours does not leave a float tail.
    const delta = Math.round(amount * SECONDS_PER_UNIT[unit]);

    const baseSec = timeToSeconds(base);
    const resultSec = operation === 'add' ? baseSec + delta : baseSec - delta;
    const dayOffset = Math.floor(resultSec / SECONDS_PER_DAY);
    const result = secondsToTime(resultSec - dayOffset * SECONDS_PER_DAY);

    return {
        result,
        formatted: formatTime(result),
        dayOffset,
    };
}

export function formatNumber(n: number): string {
    return n.toLocaleString('en-US');
}
