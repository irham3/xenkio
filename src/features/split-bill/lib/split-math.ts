// Money is split in integer minor units so shares always add up to the bill exactly.
import type { BillSummary, Currency, PersonSummary, SplitBillState } from '../types';

export const MAX_PRICE = 1e9;
export const MAX_AMOUNT = 1e12;
export const MAX_QUANTITY = 999;
export const MAX_PEOPLE = 1000;
export const MAX_PERCENT = 100;

// toFixed drops binary noise first, so 1.005 rounds to 101 cents and not 100.
const roundUnits = (value: number) => Math.round(Number(value.toFixed(6)));

export function toMinor(amount: number, decimals: number): number {
    return Number.isFinite(amount) && amount > 0 ? roundUnits(amount * 10 ** decimals) : 0;
}

export function formatMoney(minor: number, currency: Currency): string {
    const { symbol, decimals } = currency;
    const amount = (minor / 10 ** decimals).toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
    return `${symbol}${amount}`;
}

/** Splits `total` evenly; leftover units go one each, starting at index `offset`. */
export function splitEvenly(total: number, count: number, offset = 0): number[] {
    const base = Math.floor(total / count);
    const remainder = total - base * count;
    return Array.from({ length: count }, (_, i) =>
        (i - (offset % count) + count) % count < remainder ? base + 1 : base,
    );
}

/** Splits `total` in proportion to `weights` using the largest remainder method. */
export function allocate(total: number, weights: number[]): number[] {
    const sum = weights.reduce((a, b) => a + BigInt(b), BigInt(0));
    if (sum === BigInt(0)) return weights.map(() => 0);

    // BigInt: total x weight can exceed the exact integer range of a number.
    const exact = weights.map((weight) => BigInt(total) * BigInt(weight));
    const shares = exact.map((value) => Number(value / sum));
    let left = total - shares.reduce((a, b) => a + b, 0);
    const byRemainder = exact
        .map((value, index) => ({ index, remainder: Number(value % sum) }))
        .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (const { index } of byRemainder) {
        if (left <= 0) break;
        shares[index] += 1;
        left -= 1;
    }
    return shares;
}

/** Order: discount, then service charge, then tax on the discounted amount plus service. */
export function computeCharges(subtotal: number, discount: number, servicePercent: number, taxPercent: number) {
    const discountTotal = Math.min(Math.max(discount, 0), subtotal);
    const net = subtotal - discountTotal;
    const serviceChargeTotal = roundUnits((net * Math.max(servicePercent, 0)) / 100);
    const taxTotal = roundUnits(((net + serviceChargeTotal) * Math.max(taxPercent, 0)) / 100);
    return {
        discountTotal,
        serviceChargeTotal,
        taxTotal,
        grandTotal: net + serviceChargeTotal + taxTotal,
    };
}

export function calculateBill(state: SplitBillState): BillSummary {
    const { people, items, currency } = state;
    const personItems: PersonSummary['items'][] = people.map(() => []);
    let subtotal = 0;
    let unassignedSubtotal = 0;
    let unassignedCount = 0;

    items.forEach((item, itemIndex) => {
        const lineTotal = toMinor(item.price * item.quantity, currency.decimals);
        subtotal += lineTotal;
        const sharers = people.flatMap((person, i) => (item.splitAmong.includes(person.id) ? [i] : []));
        if (sharers.length === 0) {
            unassignedSubtotal += lineTotal;
            unassignedCount += 1;
            return;
        }
        // Rotating the offset stops the same person collecting every leftover unit.
        const shares = splitEvenly(lineTotal, sharers.length, itemIndex);
        sharers.forEach((personIndex, i) => {
            personItems[personIndex].push({ item, shareAmount: shares[i] });
        });
    });

    const charges = computeCharges(
        subtotal,
        toMinor(state.discountAmount, currency.decimals),
        state.serviceChargePercentage,
        state.taxPercentage,
    );

    // The last slot is the unassigned part, so the people never silently absorb or lose it.
    const subtotals = [
        ...personItems.map((list) => list.reduce((sum, entry) => sum + entry.shareAmount, 0)),
        unassignedSubtotal,
    ];
    const discounts = allocate(charges.discountTotal, subtotals);
    const nets = subtotals.map((value, i) => value - discounts[i]);
    const services = allocate(charges.serviceChargeTotal, nets);
    const taxes = allocate(
        charges.taxTotal,
        nets.map((value, i) => value + services[i]),
    );
    const totals = nets.map((value, i) => value + services[i] + taxes[i]);

    return {
        subtotal,
        ...charges,
        peopleSummaries: people.map((person, i) => ({
            person,
            items: personItems[i],
            subtotal: subtotals[i],
            discountShare: discounts[i],
            serviceChargeShare: services[i],
            taxShare: taxes[i],
            total: totals[i],
        })),
        unassigned: { itemCount: unassignedCount, total: totals[people.length] },
    };
}
