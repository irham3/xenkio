import { describe, expect, it } from 'vitest';
import type { PersonSummary, SplitBillState } from '../types';
import { allocate, calculateBill, computeCharges, splitEvenly, toMinor } from './split-math';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('split math', () => {
    it('converts to minor units without float noise', () => {
        expect(toMinor(1.005, 2)).toBe(101);
        expect(toMinor(-5, 2)).toBe(0);
        expect(toMinor(Number.POSITIVE_INFINITY, 2)).toBe(0);
        expect(toMinor(1500, 0)).toBe(1500);
    });

    it('splits and allocates without losing a unit', () => {
        expect(splitEvenly(100, 3)).toEqual([34, 33, 33]);
        expect(splitEvenly(100, 3, 1)).toEqual([33, 34, 33]);
        expect(allocate(10, [1, 1, 1])).toEqual([4, 3, 3]);
        expect(sum(allocate(99_999_999_999_999, [3e13, 3e13, 1]))).toBe(99_999_999_999_999);
        expect(allocate(0, [0, 0])).toEqual([0, 0]);
    });

    it('applies discount, service charge, then tax', () => {
        expect(computeCharges(10000, 1000, 5, 10)).toEqual({
            discountTotal: 1000,
            serviceChargeTotal: 450,
            taxTotal: 945,
            grandTotal: 10395,
        });
        expect(computeCharges(500, 900, 10, 10).grandTotal).toBe(0);
    });

    it('keeps every share whole and the totals exact', () => {
        const people = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
        const state: SplitBillState = {
            people,
            currency: { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
            items: [
                { id: '1', name: 'shared', price: 10, quantity: 1, splitAmong: ['a', 'b', 'c'] },
                { id: '2', name: 'solo', price: 3.33, quantity: 2, splitAmong: ['b', 'removed'] },
                { id: '3', name: 'nobody', price: 5, quantity: 1, splitAmong: [] },
            ],
            discountAmount: 2.5,
            serviceChargePercentage: 7.5,
            taxPercentage: 11,
            paymentMethod: '',
            paymentAccountName: '',
            paymentAccountNumber: '',
        };
        const bill = calculateBill(state);
        expect(sum(bill.peopleSummaries.map((p) => p.total)) + bill.unassigned.total).toBe(bill.grandTotal);
        expect(bill.unassigned.itemCount).toBe(1);
        const keys: (keyof PersonSummary)[] = ['discountShare', 'taxShare', 'serviceChargeShare'];
        for (const key of keys) {
            expect(bill.peopleSummaries.every((p) => Number.isInteger(p[key]) && Number(p[key]) >= 0)).toBe(true);
        }
        expect(bill.peopleSummaries[1].items[1].shareAmount).toBe(666);
    });
});
