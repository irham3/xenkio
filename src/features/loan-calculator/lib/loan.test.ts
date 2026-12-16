import { describe, expect, it } from 'vitest';
import { schedule, toCsv, totals } from './loan';

const loan = (amount: number, annualRate: number, months: number) =>
    schedule({ amount, annualRate, months, decimals: 2 });

describe('loan schedule', () => {
    it('matches known monthly payments and pays the loan off', () => {
        expect(loan(100_000, 6, 360)[0].payment).toBe(599.55);
        const rows = loan(200_000, 6.5, 360);
        expect(rows[0].payment).toBe(1264.14);
        expect(rows).toHaveLength(360);
        expect(rows.at(-1)?.balance).toBe(0);
        const { paid, interest } = totals(rows, 2);
        expect(paid - interest).toBeCloseTo(200_000, 6);
    });

    it('splits a loan without interest evenly, the last payment taking the remainder', () => {
        const rows = loan(1000, 0, 3);
        expect(rows.map((row) => row.payment)).toEqual([333.33, 333.33, 333.34]);
        expect(totals(rows, 2).interest).toBe(0);
    });

    it('writes one CSV line for each month', () => {
        expect(toCsv(loan(1200, 0, 2), 0)).toBe(
            'Month,Payment,Principal,Interest,Balance\n1,600,600,0,600\n2,600,600,0,0\n',
        );
    });
});
