import { TimestampOptions } from './types';

// Used where the browser cannot list its time zones.
const FALLBACK_TIMEZONES = [
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Dubai',
    'Asia/Jakarta',
    'Asia/Singapore',
    'Asia/Shanghai',
    'Asia/Tokyo',
    'Australia/Sydney',
    'Pacific/Auckland',
];

export function listTimeZones(local: string): string[] {
    const known =
        typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : FALLBACK_TIMEZONES;
    return [...new Set(['UTC', local, ...known])];
}

export const QUICK_TIMESTAMPS = [
    { label: 'Now', getValue: () => Math.floor(Date.now() / 1000) },
    {
        label: 'Start of today',
        getValue: () => {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            return Math.floor(now.getTime() / 1000);
        },
    },
    {
        label: 'Start of week',
        getValue: () => {
            const now = new Date();
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1);
            now.setDate(diff);
            now.setHours(0, 0, 0, 0);
            return Math.floor(now.getTime() / 1000);
        },
    },
    {
        label: 'Start of month',
        getValue: () => {
            const now = new Date();
            now.setDate(1);
            now.setHours(0, 0, 0, 0);
            return Math.floor(now.getTime() / 1000);
        },
    },
    {
        label: 'Start of year',
        getValue: () => {
            const now = new Date();
            now.setMonth(0, 1);
            now.setHours(0, 0, 0, 0);
            return Math.floor(now.getTime() / 1000);
        },
    },
];

export const DEFAULT_OPTIONS: TimestampOptions = {
    timestamp: '',
    unit: 'seconds',
    timezone: '',
};
