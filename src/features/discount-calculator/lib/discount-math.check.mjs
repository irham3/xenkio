import assert from 'node:assert/strict';
import { parseAmount, parsePercent, calculateDiscount, formatCents } from './discount-math.ts';

const amounts = ['250,000', '1.250.000', '1,234.50', '1.234,50', '12,5', '12.5', '', '.'];
assert.deepEqual(amounts.map(parseAmount), [250000, 1250000, 1234.5, 1234.5, 12.5, 12.5, 0, 0]);
assert.equal(parsePercent('12,5'), 12.5);
assert.equal(parsePercent('250'), 100);

const r = calculateDiscount({
    price: 19.99, discountType: 'percent', discount: 15, additionalPercent: 10, taxPercent: 8.25,
});
assert.equal(r.price - r.firstSaving - r.secondSaving + r.taxAmount, r.finalPrice);
assert.deepEqual([r.firstSaving, r.secondSaving, r.taxAmount, r.finalPrice], [300, 170, 126, 1655]);

const flat = calculateDiscount({
    price: 50, discountType: 'amount', discount: 80, additionalPercent: 0, taxPercent: 10,
});
assert.deepEqual([flat.totalSaving, flat.finalPrice, flat.effectiveDiscount], [5000, 0, 100]);
assert.equal(
    calculateDiscount({ price: 1.005, discountType: 'percent', discount: 0, additionalPercent: 0, taxPercent: 0 }).price,
    101,
);
assert.equal(formatCents(123456789050), '1,234,567,890.50');
assert.equal(formatCents(25000000), '250,000');

console.log('discount-math ok');
