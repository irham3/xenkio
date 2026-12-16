'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { EmptyState } from '@/components/shared';
import { parseAmount, parsePercent } from '@/features/discount-calculator/lib/discount-math';
import { downloadAll } from '@/lib/batch-download';
import { MAX_AMOUNT, MAX_MONTHS, MAX_RATE, schedule, toCsv, totals } from '../lib/loan';

// Rupiah is paid in whole units, although its ISO definition has two decimals
const CURRENCIES = { IDR: 0, USD: 2, EUR: 2, GBP: 2, SGD: 2, MYR: 2, AUD: 2, INR: 2, JPY: 0 };
type Currency = keyof typeof CURRENCIES;

const noSubscription = () => () => {};
const keepNumeric = (raw: string) => raw.replace(/[^0-9.,]/g, '');

export function LoanCalculator() {
    // The visitor's own way of writing numbers, known only in the browser
    const locale = useSyncExternalStore(
        noSubscription,
        () => navigator.language,
        () => 'en-US',
    );
    const [typedAmount, setAmount] = useState<string | null>(null);
    const [rate, setRate] = useState('9');
    const [term, setTerm] = useState('15');
    const [unit, setUnit] = useState<'years' | 'months'>('years');
    const [chosen, setChosen] = useState<Currency | null>(null);
    const currency = chosen ?? (/^(id|.*-ID$)/.test(locale) ? 'IDR' : 'USD');
    const decimals = CURRENCIES[currency];
    // An example that is a sensible loan in the currency shown, until something is typed
    const amount = typedAmount ?? (currency === 'IDR' || currency === 'JPY' ? '500000000' : '250000');

    const principal = parseAmount(amount);
    const annualRate = parsePercent(rate, MAX_RATE);
    const months = Math.round(parseAmount(term) * (unit === 'years' ? 12 : 1));
    const error =
        principal > MAX_AMOUNT
            ? 'The amount is too large. The limit is 1,000,000,000,000.'
            : months > MAX_MONTHS
              ? 'The term is too long. The limit is 50 years (600 months).'
              : null;

    const rows = useMemo(
        () => (error || !principal || !months ? [] : schedule({ amount: principal, annualRate, months, decimals })),
        [error, principal, annualRate, months, decimals],
    );
    const total = totals(rows, decimals);
    const money = useMemo(
        () =>
            new Intl.NumberFormat(locale, {
                style: 'currency',
                currency,
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
            }),
        [locale, currency, decimals],
    );

    const save = () =>
        void downloadAll(
            [{ name: 'amortization.csv', blob: new Blob([toCsv(rows, decimals)], { type: 'text/csv' }) }],
            'amortization.csv',
        );

    const input = (id: string, label: string, value: string, set: (value: string) => void) => (
        <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {label}
            </label>
            <input
                id={id}
                className="field h-12 w-full px-4 text-lg font-semibold"
                inputMode="decimal"
                value={value}
                onChange={(event) => set(keepNumeric(event.target.value))}
            />
        </div>
    );

    return (
        <div className="w-full space-y-5">
            <div className="panel grid gap-6 p-5 lg:grid-cols-5 lg:p-6">
                <div className="space-y-4 lg:col-span-2">
                    {input('loan-amount', 'Loan amount', amount, setAmount)}
                    <div className="space-y-1.5">
                        <label htmlFor="loan-currency" className="block text-sm font-semibold text-ink">
                            Currency
                        </label>
                        <select
                            id="loan-currency"
                            className="field h-12 w-full px-4"
                            value={currency}
                            onChange={(event) => setChosen(event.target.value as Currency)}
                        >
                            {Object.keys(CURRENCIES).map((code) => (
                                <option key={code}>{code}</option>
                            ))}
                        </select>
                    </div>
                    {input('loan-rate', 'Interest rate (% a year)', rate, setRate)}
                    <div className="grid grid-cols-2 items-end gap-3">
                        {input('loan-term', 'Term', term, setTerm)}
                        <select
                            aria-label="Term unit"
                            className="field h-12 w-full px-4"
                            value={unit}
                            onChange={(event) => setUnit(event.target.value === 'months' ? 'months' : 'years')}
                        >
                            <option value="years">years</option>
                            <option value="months">months</option>
                        </select>
                    </div>
                    {error && (
                        <p role="alert" className="text-sm font-medium text-error-600">
                            {error}
                        </p>
                    )}
                </div>
                <div className="lg:col-span-3" aria-live="polite">
                    {rows.length === 0 ? (
                        <EmptyState>Enter an amount and a term to see the payment</EmptyState>
                    ) : (
                        <dl className="space-y-5">
                            <div>
                                <dt className="text-sm text-gray-600">Monthly payment</dt>
                                <dd className="text-4xl font-semibold tracking-tight text-ink md:text-5xl">
                                    {money.format(total.monthly)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-sm text-gray-600">Total paid</dt>
                                <dd className="text-xl font-semibold text-ink">{money.format(total.paid)}</dd>
                            </div>
                            <div>
                                <dt className="text-sm text-gray-600">Total interest</dt>
                                <dd className="text-xl font-semibold text-ink">{money.format(total.interest)}</dd>
                            </div>
                        </dl>
                    )}
                </div>
            </div>

            {rows.length > 0 && (
                <div className="panel space-y-3 p-5 lg:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-ink">Amortization table</h2>
                        <button type="button" className="btn-secondary text-sm" onClick={save}>
                            <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                            Download CSV
                        </button>
                    </div>
                    <div
                        className="max-h-[28rem] overflow-auto"
                        tabIndex={0}
                        role="region"
                        aria-label="Payments by month"
                    >
                        <table className="w-full text-right text-sm tabular-nums">
                            <thead className="sticky top-0 bg-surface text-gray-600">
                                <tr>
                                    {['Month', 'Payment', 'Principal', 'Interest', 'Balance'].map((heading) => (
                                        <th key={heading} scope="col" className="px-2 py-2 font-medium">
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.month} className="border-t border-gray-100 text-ink">
                                        <th scope="row" className="px-2 py-1.5 font-normal text-gray-600">
                                            {row.month}
                                        </th>
                                        {[row.payment, row.principal, row.interest, row.balance].map((value, i) => (
                                            <td key={i} className="whitespace-nowrap px-2 py-1.5">
                                                {money.format(value)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
