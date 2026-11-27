// Money is computed in integer cents so the breakdown always adds up to the total.
export const MAX_PRICE = 1e12;
export const MAX_TAX_PERCENT = 1000;

export type DiscountType = 'percent' | 'amount';

export interface DiscountInput {
    price: number;
    discountType: DiscountType;
    /** Percent (0-100) or an amount off, depending on discountType. */
    discount: number;
    additionalPercent: number;
    taxPercent: number;
}

/** Reads "1,234.50", "1.234,50", "1.250.000", "12,5" and "12.5". */
export function parseAmount(raw: string): number {
    const text = raw.replace(/[^0-9.,]/g, '');
    const lastDot = text.lastIndexOf('.');
    const lastComma = text.lastIndexOf(',');
    let decimalAt = Math.max(lastDot, lastComma);
    const mixed = lastDot >= 0 && lastComma >= 0;
    if (!mixed && decimalAt >= 0) {
        const separator = text[decimalAt];
        const repeated = text.indexOf(separator) !== decimalAt;
        // A lone comma before exactly three digits is a thousands separator ("250,000").
        const grouping = separator === ',' && text.length - decimalAt === 4;
        if (repeated || grouping) decimalAt = -1;
    }
    const whole = (decimalAt < 0 ? text : text.slice(0, decimalAt)).replace(/[.,]/g, '');
    const fraction = decimalAt < 0 ? '' : text.slice(decimalAt + 1);
    return Number(`${whole || '0'}.${fraction || '0'}`);
}

export function parsePercent(raw: string, max = 100): number {
    const value = Number.parseFloat(raw.replace(',', '.'));
    return Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0;
}

// toFixed drops binary noise first, so 1.005 rounds to 101 cents and not 100.
const roundCents = (cents: number) => Math.round(Number(cents.toFixed(6)));
const percentOf = (cents: number, percent: number) => roundCents((cents * percent) / 100);

export function calculateDiscount(input: DiscountInput) {
    const price = roundCents(input.price * 100);
    const firstSaving =
        input.discountType === 'percent'
            ? percentOf(price, input.discount)
            : Math.min(roundCents(input.discount * 100), price);
    const afterFirst = price - firstSaving;
    // Stacked: the second discount applies to the already reduced price.
    const secondSaving = percentOf(afterFirst, input.additionalPercent);
    const subtotal = afterFirst - secondSaving;
    const taxAmount = percentOf(subtotal, input.taxPercent);
    const totalSaving = firstSaving + secondSaving;

    return {
        price,
        firstSaving,
        afterFirst,
        secondSaving,
        subtotal,
        taxAmount,
        finalPrice: subtotal + taxAmount,
        totalSaving,
        effectiveDiscount: price > 0 ? (totalSaving / price) * 100 : 0,
    };
}

export function formatCents(cents: number): string {
    const digits = cents % 100 === 0 ? 0 : 2;
    return (cents / 100).toLocaleString('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });
}
