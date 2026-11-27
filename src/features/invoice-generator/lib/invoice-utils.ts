import { CURRENCY_OPTIONS, InvoiceData, InvoiceTotals, InvoiceItem } from '../types';

export const MAX_QUANTITY = 1_000_000_000;
export const MAX_UNIT_PRICE = 1_000_000_000_000;

// ISO gives IDR two decimals, but sen are not in circulation and invoices omit them.
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'IDR']);

export function clampNumber(value: number, max: number): number {
    return Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0;
}

export function currencyDecimals(currency: string): number {
    return ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2;
}

export function currencySymbol(currency: string): string {
    return CURRENCY_OPTIONS.find(c => c.value === currency)?.symbol ?? currency;
}

// toPrecision removes binary float noise so that 1.005 rounds up to 1.01.
export function roundMoney(amount: number, currency: string): number {
    const factor = 10 ** currencyDecimals(currency);
    return Math.round(Number((amount * factor).toPrecision(15))) / factor;
}

export function generateInvoiceNumber(): string {
    const randomNum = Math.floor(Math.random() * 100000);
    return `INV-${randomNum.toString().padStart(5, '0')}`;
}

export function calculateItemTotal(item: InvoiceItem, currency: string): number {
    return roundMoney(item.quantity * item.unitPrice, currency);
}

export function calculateTotals(
    items: InvoiceItem[],
    settings: InvoiceData['settings']
): InvoiceTotals {
    const { currency } = settings;
    const subtotal = roundMoney(
        items.reduce((sum, item) => sum + calculateItemTotal(item, currency), 0),
        currency
    );

    const discount = settings.discountEnabled
        ? roundMoney((subtotal * clampNumber(settings.discountRate, 100)) / 100, currency)
        : 0;

    const taxableAmount = roundMoney(subtotal - discount, currency);
    const tax = settings.taxEnabled
        ? roundMoney((taxableAmount * clampNumber(settings.taxRate, 100)) / 100, currency)
        : 0;

    const total = roundMoney(taxableAmount + tax, currency);

    return {
        subtotal,
        discount,
        tax,
        total,
    };
}

function formatAmount(amount: number, currency: string, maxDecimals: number): string {
    const formatted = amount.toLocaleString('en-US', {
        minimumFractionDigits: currencyDecimals(currency),
        maximumFractionDigits: maxDecimals,
    });
    return `${currencySymbol(currency)}${formatted}`;
}

export function formatCurrency(amount: number, currency: string): string {
    return formatAmount(amount, currency, currencyDecimals(currency));
}

/** Unit prices may be finer than the currency (e.g. $0.125 per unit), so show them unrounded. */
export function formatUnitPrice(amount: number, currency: string): string {
    return formatAmount(amount, currency, 4);
}

// "YYYY-MM-DD" parses as UTC midnight, so it must also be formatted in UTC.
export function formatDisplayDate(dateString: string, month: 'long' | 'short' = 'long'): string {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('en-US', { year: 'numeric', month, day: 'numeric', timeZone: 'UTC' });
}

/** Local calendar date as "YYYY-MM-DD", offset by a number of days. */
function localDate(offsetDays: number): string {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

export function getDefaultDueDate(): string {
    return localDate(30);
}

export function getTodayDate(): string {
    return localDate(0);
}

export function createEmptyItem(): InvoiceItem {
    return {
        id: crypto.randomUUID(),
        description: '',
        quantity: 1,
        unitPrice: 0,
    };
}
