import { Plus, ArrowsLeftRight } from '@phosphor-icons/react/dist/ssr';
import type { DateUnit } from './types';

export const UNIT_OPTIONS: { value: DateUnit; label: string; singular: string }[] = [
    { value: 'days', label: 'Days', singular: 'day' },
    { value: 'weekdays', label: 'Weekdays (Mon to Fri)', singular: 'weekday' },
    { value: 'weeks', label: 'Weeks', singular: 'week' },
    { value: 'months', label: 'Months', singular: 'month' },
    { value: 'years', label: 'Years', singular: 'year' },
];

/* ------------------------------------------------------------------ */
/*  Mode tabs                                                         */
/* ------------------------------------------------------------------ */

export const MODE_OPTIONS = [
    { key: 'difference' as const, label: 'Date difference', icon: ArrowsLeftRight },
    { key: 'add-subtract' as const, label: 'Add / Subtract', icon: Plus },
];
