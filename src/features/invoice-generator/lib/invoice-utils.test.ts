import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type InvoiceItem } from '../types';
import { calculateTotals, formatCurrency, roundMoney } from './invoice-utils';

const line = (quantity: number, unitPrice: number): InvoiceItem => ({ id: 'x', description: '', quantity, unitPrice });

describe('invoice money', () => {
    it('rounds half up despite binary noise', () => {
        expect(roundMoney(1.005, 'USD')).toBe(1.01);
        expect(roundMoney(2.675, 'USD')).toBe(2.68);
        expect(roundMoney(1234.5, 'JPY')).toBe(1235);
        expect(roundMoney(0.1 + 0.2, 'USD')).toBe(0.3);
    });

    it('applies discount first, then tax on the discounted amount', () => {
        const settings = {
            ...DEFAULT_SETTINGS,
            currency: 'USD',
            discountEnabled: true,
            discountRate: 10,
            taxEnabled: true,
            taxRate: 8.25,
        };
        expect(calculateTotals([line(3, 19.99), line(1, 0.01)], settings)).toEqual({
            subtotal: 59.98,
            discount: 6,
            tax: 4.45,
            total: 58.43,
        });
    });

    it('ignores disabled and out-of-range rates', () => {
        const off = { ...DEFAULT_SETTINGS, discountEnabled: false, taxEnabled: false };
        expect(calculateTotals([line(2, 50)], off).total).toBe(100);
        const wild = {
            ...DEFAULT_SETTINGS,
            discountEnabled: true,
            discountRate: 250,
            taxEnabled: true,
            taxRate: Number.NaN,
        };
        expect(calculateTotals([line(2, 50)], wild)).toMatchObject({ discount: 100, tax: 0, total: 0 });
    });

    it('formats zero-decimal currencies without cents', () => {
        expect(formatCurrency(1234567, 'IDR')).toBe('Rp1,234,567');
        expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50');
    });
});
