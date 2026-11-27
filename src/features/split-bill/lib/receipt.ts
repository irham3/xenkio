import type { BillSummary, Currency, PaymentInfo } from '../types';
import { formatMoney } from './split-math';

export type ReceiptRow =
    | { kind: 'title' | 'heading' | 'body' | 'note'; label: string; value?: string }
    | { kind: 'divider' };

/** One description of the receipt, used for both the PDF and the shared text. */
export function buildReceiptRows(
    summary: BillSummary,
    currency: Currency,
    payment: PaymentInfo,
    date: Date
): ReceiptRow[] {
    const money = (value: number) => formatMoney(value, currency);
    const charges = (discount: number, service: number, tax: number): ReceiptRow[] => {
        const rows: ReceiptRow[] = [];
        if (discount > 0) rows.push({ kind: 'note', label: 'Discount', value: `-${money(discount)}` });
        if (service > 0) rows.push({ kind: 'note', label: 'Service charge', value: money(service) });
        if (tax > 0) rows.push({ kind: 'note', label: 'Tax', value: money(tax) });
        return rows;
    };

    const rows: ReceiptRow[] = [
        { kind: 'title', label: 'Split Bill Receipt' },
        { kind: 'note', label: `${date.toLocaleString()} · ${currency.code} · xenkio.com` },
        { kind: 'divider' },
    ];

    for (const person of summary.peopleSummaries) {
        rows.push({ kind: 'heading', label: person.person.name, value: money(person.total) });
        for (const { item, shareAmount } of person.items) {
            const split = item.splitAmong.length > 1 ? `, split ${item.splitAmong.length} ways` : '';
            rows.push({
                kind: 'body',
                label: `${item.quantity}x ${item.name}${split}`,
                value: money(shareAmount),
            });
        }
        rows.push(
            ...charges(person.discountShare, person.serviceChargeShare, person.taxShare),
            { kind: 'divider' }
        );
    }

    if (summary.unassigned.total > 0) {
        rows.push(
            { kind: 'heading', label: 'Not assigned to anyone', value: money(summary.unassigned.total) },
            { kind: 'divider' }
        );
    }

    rows.push(
        { kind: 'body', label: 'Subtotal', value: money(summary.subtotal) },
        ...charges(summary.discountTotal, summary.serviceChargeTotal, summary.taxTotal),
        { kind: 'heading', label: 'Grand total', value: money(summary.grandTotal) }
    );

    const paymentRows = [
        ['Bank / method', payment.method],
        ['Account name', payment.accountName],
        ['Account number', payment.accountNumber],
    ].filter(([, value]) => value);
    if (paymentRows.length > 0) {
        rows.push({ kind: 'divider' }, { kind: 'heading', label: 'Payment instructions' });
        rows.push(
            ...paymentRows.map(([label, value]): ReceiptRow => ({ kind: 'body', label, value }))
        );
    }

    return rows;
}

export function receiptToText(rows: ReceiptRow[]): string {
    return rows
        .map((row) => {
            if (row.kind === 'divider') return '';
            const line = row.value ? `${row.label}: ${row.value}` : row.label;
            return row.kind === 'body' || row.kind === 'note' ? `  ${line}` : line;
        })
        .join('\n');
}
