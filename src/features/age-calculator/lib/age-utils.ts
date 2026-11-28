import type { AgeResult, AgeDetails } from '../types';

const DAY_MS = 86_400_000;

const BIRTHSTONES: Record<number, string> = {
    1: 'Garnet',
    2: 'Amethyst',
    3: 'Aquamarine',
    4: 'Diamond',
    5: 'Emerald',
    6: 'Alexandrite',
    7: 'Ruby',
    8: 'Peridot',
    9: 'Sapphire',
    10: 'Opal',
    11: 'Topaz',
    12: 'Tanzanite',
};

const SEASONS: Record<number, string> = {
    1: 'Winter',
    2: 'Winter',
    3: 'Spring',
    4: 'Spring',
    5: 'Spring',
    6: 'Summer',
    7: 'Summer',
    8: 'Summer',
    9: 'Autumn',
    10: 'Autumn',
    11: 'Autumn',
    12: 'Winter',
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// Calendar dates are held as UTC midnight so daylight saving never shifts a day count.
function utcDate(year: number, month: number, day: number): Date {
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    return date;
}

export function parseDateString(dateStr: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!match) return null;
    const date = utcDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    // Rejects rollovers such as 2023-02-30.
    return toDateString(date) === dateStr ? date : null;
}

export function toDateString(date: Date): string {
    return date.toISOString().slice(0, 10);
}

/** Today's date as seen on the user's own clock. */
export function getTodayString(now = new Date()): string {
    return toDateString(utcDate(now.getFullYear(), now.getMonth(), now.getDate()));
}

/** Adds months, clamping to the last day of a shorter month (Jan 31 + 1 = Feb 28/29). */
export function addMonths(date: Date, months: number): Date {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + months;
    const lastDay = utcDate(year, month + 1, 0).getUTCDate();
    return utcDate(year, month, Math.min(date.getUTCDate(), lastDay));
}

export function calculateAge(birthDate: Date, referenceDate: Date): AgeResult {
    let months =
        (referenceDate.getUTCFullYear() - birthDate.getUTCFullYear()) * 12 +
        referenceDate.getUTCMonth() -
        birthDate.getUTCMonth();
    if (addMonths(birthDate, months) > referenceDate) months -= 1;

    return {
        years: Math.floor(months / 12),
        months: months % 12,
        days: calculateTotalDays(addMonths(birthDate, months), referenceDate),
    };
}

export function calculateTotalDays(from: Date, to: Date): number {
    return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** First birthday on or after the reference date. Feb 29 falls on Feb 28 in common years. */
export function getNextBirthday(birthDate: Date, referenceDate: Date): Date {
    const years = Math.max(1, referenceDate.getUTCFullYear() - birthDate.getUTCFullYear());
    const candidate = addMonths(birthDate, years * 12);
    return candidate >= referenceDate ? candidate : addMonths(birthDate, (years + 1) * 12);
}

export function calculateAgeDetails(birthDate: Date, referenceDate: Date): AgeDetails {
    const age = calculateAge(birthDate, referenceDate);
    const totalDays = calculateTotalDays(birthDate, referenceDate);
    const nextBirthday = getNextBirthday(birthDate, referenceDate);
    const birthMonth = birthDate.getUTCMonth() + 1;

    return {
        age,
        totalDays,
        totalWeeks: Math.floor(totalDays / 7),
        totalMonths: age.years * 12 + age.months,
        totalHours: totalDays * 24,
        nextBirthday,
        turningAge: nextBirthday.getUTCFullYear() - birthDate.getUTCFullYear(),
        daysUntilBirthday: calculateTotalDays(referenceDate, nextBirthday),
        dayOfBirth: DAY_NAMES[birthDate.getUTCDay()],
        birthstone: BIRTHSTONES[birthMonth],
        season: SEASONS[birthMonth],
        leapYearBorn: isLeapYear(birthDate.getUTCFullYear()),
        leapDayBorn: birthMonth === 2 && birthDate.getUTCDate() === 29,
    };
}

export function formatNumber(num: number): string {
    return num.toLocaleString('en-US');
}

export function formatDate(date: Date): string {
    return date.toLocaleDateString('en-US', {
        timeZone: 'UTC',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}
