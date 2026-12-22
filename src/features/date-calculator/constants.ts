import type { DateUnit } from './types';

export const UNIT_OPTIONS: { value: DateUnit; label: string; singular: string }[] = [
    { value: 'days', label: 'Days', singular: 'day' },
    { value: 'weekdays', label: 'Weekdays (Mon to Fri)', singular: 'weekday' },
    { value: 'weeks', label: 'Weeks', singular: 'week' },
    { value: 'months', label: 'Months', singular: 'month' },
    { value: 'years', label: 'Years', singular: 'year' },
];
