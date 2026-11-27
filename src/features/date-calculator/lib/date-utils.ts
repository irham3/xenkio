import type { DateDifference, DateAddSubtractResult, DateUnit } from '../types';

const DAY_MS = 86_400_000;
export const MAX_AMOUNT = 100_000;

const DAY_NAMES = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

// Calendar dates are held as UTC midnight so daylight saving never shifts a day count.
function utcDate(year: number, month: number, day: number): Date {
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    return date;
}

export function toDateString(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function parseDateString(dateStr: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!match) return null;
    const date = utcDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    // Rejects rollovers such as 2023-02-30.
    return toDateString(date) === dateStr ? date : null;
}

/** Today's date as seen on the user's own clock. */
export function getTodayString(now = new Date()): string {
    return toDateString(utcDate(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * DAY_MS);
}

/** Adds months, clamping to the last day of a shorter month (Jan 31 + 1 = Feb 28/29). */
export function addMonths(date: Date, months: number): Date {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + months;
    return utcDate(year, month, Math.min(date.getUTCDate(), getDaysInMonth(year, month)));
}

export function isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
    return utcDate(year, month + 1, 0).getUTCDate();
}

function daysBetween(from: Date, to: Date): number {
    return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function getDayOfYear(date: Date): number {
    return daysBetween(utcDate(date.getUTCFullYear(), 0, 0), date);
}

/** ISO 8601 week number: weeks start on Monday and belong to the year of their Thursday. */
export function getWeekNumber(date: Date): number {
    const thursday = addDays(date, 4 - (date.getUTCDay() || 7));
    return Math.ceil(getDayOfYear(thursday) / 7);
}

function isWeekend(day: number): boolean {
    return day === 0 || day === 6;
}

/** Monday to Friday days in [start, end). */
function countWeekdays(start: Date, end: Date): number {
    const total = daysBetween(start, end);
    let count = Math.floor(total / 7) * 5;
    for (let i = 0; i < total % 7; i++) {
        if (!isWeekend((start.getUTCDay() + i) % 7)) count++;
    }
    return count;
}

/** Order-independent. The earlier date is counted; the later one only if `includeEnd`. */
export function calculateDateDifference(
    date1: Date,
    date2: Date,
    includeEnd = false
): DateDifference {
    const start = date1 < date2 ? date1 : date2;
    const last = date1 < date2 ? date2 : date1;
    const end = includeEnd ? addDays(last, 1) : last;

    let totalMonths =
        (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
        end.getUTCMonth() -
        start.getUTCMonth();
    if (addMonths(start, totalMonths) > end) totalMonths -= 1;

    const totalDays = daysBetween(start, end);
    const weekdaysOnly = countWeekdays(start, end);

    return {
        years: Math.floor(totalMonths / 12),
        months: totalMonths % 12,
        days: daysBetween(addMonths(start, totalMonths), end),
        totalDays,
        totalWeeks: Math.floor(totalDays / 7),
        totalMonths,
        totalHours: totalDays * 24,
        totalMinutes: totalDays * 1440,
        totalSeconds: totalDays * 86400,
        weekdaysOnly,
        weekendsOnly: totalDays - weekdaysOnly,
    };
}

function addWeekdays(date: Date, amount: number): Date {
    const step = amount < 0 ? -1 : 1;
    let result = date;
    for (let left = Math.abs(amount); left > 0; ) {
        result = addDays(result, step);
        if (!isWeekend(result.getUTCDay())) left--;
    }
    return result;
}

/** Negative amounts subtract. Returns null when the result leaves years 1-9999. */
export function addToDate(date: Date, amount: number, unit: DateUnit): Date | null {
    const result = {
        days: () => addDays(date, amount),
        weekdays: () => addWeekdays(date, amount),
        weeks: () => addDays(date, amount * 7),
        months: () => addMonths(date, amount),
        years: () => addMonths(date, amount * 12),
    }[unit]();
    const year = result.getUTCFullYear();
    return year >= 1 && year <= 9999 ? result : null;
}

export function getDateAddSubtractResult(date: Date): DateAddSubtractResult {
    return {
        resultDate: date,
        dayOfWeek: DAY_NAMES[date.getUTCDay()],
        formattedDate: formatDateLong(date),
        isLeapYear: isLeapYear(date.getUTCFullYear()),
        daysInMonth: getDaysInMonth(date.getUTCFullYear(), date.getUTCMonth()),
        weekNumber: getWeekNumber(date),
        dayOfYear: getDayOfYear(date),
    };
}

export function formatNumber(num: number): string {
    return num.toLocaleString('en-US');
}

export function formatDateLong(date: Date): string {
    return date.toLocaleDateString('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}
