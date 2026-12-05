import { describe, expect, it } from 'vitest';
import { calculateDiscount, formatCents, parseAmount, parsePercent } from './discount-math';

describe('discount math', () => {
    it('reads amounts in either locale', () => {
        const amounts = ['250,000', '1.250.000', '1,234.50', '1.234,50', '12,5', '12.5', '', '.'];
        expect(amounts.map(parseAmount)).toEqual([250000, 1250000, 1234.5, 1234.5, 12.5, 12.5, 0, 0]);
        expect(parsePercent('12,5')).toBe(12.5);
        expect(parsePercent('250')).toBe(100);
    });

    it('stacks discounts and tax in integer cents', () => {
        const r = calculateDiscount({
            price: 19.99,
            discountType: 'percent',
            discount: 15,
            additionalPercent: 10,
            taxPercent: 8.25,
        });
        expect([r.firstSaving, r.secondSaving, r.taxAmount, r.finalPrice]).toEqual([300, 170, 126, 1655]);
        expect(r.price - r.firstSaving - r.secondSaving + r.taxAmount).toBe(r.finalPrice);
    });

    it('caps a flat discount at the price', () => {
        const flat = calculateDiscount({
            price: 50,
            discountType: 'amount',
            discount: 80,
            additionalPercent: 0,
            taxPercent: 10,
        });
        expect([flat.totalSaving, flat.finalPrice, flat.effectiveDiscount]).toEqual([5000, 0, 100]);
    });

    it('rounds half cents up despite binary noise', () => {
        const r = calculateDiscount({
            price: 1.005,
            discountType: 'percent',
            discount: 0,
            additionalPercent: 0,
            taxPercent: 0,
        });
        expect(r.price).toBe(101);
        expect(formatCents(123456789050)).toBe('1,234,567,890.50');
        expect(formatCents(25000000)).toBe('250,000');
    });
});
