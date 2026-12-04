import { describe, expect, it } from 'vitest';
import type { TimeOperation } from '../types';
import { addSubtractTime, calculateTimeDifference, parseTimeInput } from './time-utils';

const time = (value: string) => {
    const parsed = parseTimeInput(value);
    if (!parsed) throw new Error(`bad time ${value}`);
    return parsed;
};

describe('time utils', () => {
    it.each(['', '5', '5:', ':30', '10:60', '10:00:60', '1.5:00', '1e1:00', '-1:00', '1:2:3:4'])(
        'rejects "%s"',
        (bad) => expect(parseTimeInput(bad)).toBeNull(),
    );

    it('treats an earlier end as the next day', () => {
        const night = calculateTimeDifference(time('22:00'), time('06:30'));
        expect(night.formatted).toBe('-15:30:00');
        expect(night.overnight).toBe('08:30:00');
        expect(calculateTimeDifference(time('00:00'), time('23:59:59')).overnight).toBeNull();
        expect(calculateTimeDifference(time('30:00'), time('06:00')).overnight).toBeNull();
    });

    it.each<[string, number, TimeOperation, string, number]>([
        ['01:00', 2, 'subtract', '23:00:00', -1],
        ['00:00', 24, 'subtract', '00:00:00', -1],
        ['23:00', 1, 'add', '00:00:00', 1],
        ['23:00', 49, 'add', '00:00:00', 3],
        ['00:00', 1.1, 'add', '01:06:00', 0],
    ])('%s %s h %s', (base, amount, operation, formatted, dayOffset) => {
        const result = addSubtractTime(time(base), amount, 'hours', operation);
        expect([result.formatted, result.dayOffset]).toEqual([formatted, dayOffset]);
    });
});
