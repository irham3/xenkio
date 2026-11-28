/**
 * Reads "1,234.5", "8,5" (decimal comma), "-3", "−3" (minus sign) and "1e6".
 * Returns NaN for anything else, including an empty or half-typed value.
 */
export function parseNumber(input: string): number {
    let text = input.replace(/\s/g, '').replace(/−/g, '-');

    if (/^[-+]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(text)) {
        text = text.replace(/,/g, '');
    } else {
        text = text.replace(',', '.');
    }

    if (!/^[-+]?(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?$/i.test(text)) return Number.NaN;

    const value = Number(text);
    return Number.isFinite(value) ? value : Number.NaN;
}

/** Four decimals from 1 upwards; six significant digits below that, so small results never show as 0. */
export function formatNumber(value: number): string {
    if (!Number.isFinite(value)) return 'Not available';
    if (value === 0) return '0';

    return value.toLocaleString(
        'en-US',
        Math.abs(value) < 1 ? { maximumSignificantDigits: 6 } : { maximumFractionDigits: 4 },
    );
}

export function formatPercent(value: number): string {
    return `${formatNumber(value)}%`;
}
