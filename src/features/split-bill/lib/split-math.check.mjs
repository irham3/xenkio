import assert from 'node:assert/strict';
import { toMinor, splitEvenly, allocate, computeCharges, calculateBill } from './split-math.ts';

const sum = (values) => values.reduce((a, b) => a + b, 0);

assert.equal(toMinor(1.005, 2), 101);
assert.equal(toMinor(-5, 2), 0);
assert.equal(toMinor(Infinity, 2), 0);
assert.deepEqual(splitEvenly(100, 3), [34, 33, 33]);
assert.deepEqual(splitEvenly(100, 3, 1), [33, 34, 33]);
assert.deepEqual(allocate(10, [1, 1, 1]), [4, 3, 3]);
assert.equal(sum(allocate(99_999_999_999_999, [3e13, 3e13, 1])), 99_999_999_999_999);
assert.deepEqual(allocate(0, [0, 0]), [0, 0]);
assert.deepEqual(computeCharges(10000, 1000, 5, 10), {
    discountTotal: 1000, serviceChargeTotal: 450, taxTotal: 945, grandTotal: 10395,
});
assert.equal(computeCharges(500, 900, 10, 10).grandTotal, 0);

const people = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const bill = calculateBill({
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
});
const totals = bill.peopleSummaries.map((p) => p.total);
assert.equal(sum(totals) + bill.unassigned.total, bill.grandTotal);
assert.equal(bill.unassigned.itemCount, 1);
for (const key of ['discountShare', 'taxShare', 'serviceChargeShare']) {
    assert.ok(bill.peopleSummaries.every((p) => Number.isInteger(p[key]) && p[key] >= 0));
}
assert.equal(bill.peopleSummaries[1].items[1].shareAmount, 666);

console.log('split-math ok');
