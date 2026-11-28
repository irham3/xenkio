const MAX_INTEGER_DIGITS = 9;
const MAX_DECIMALS = 4;

/** Keeps a typed dimension numeric: "1,920" is a thousands separator, "8,5" a decimal comma. */
export function sanitizeDimension(value: string): string {
    const grouped = /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(value.trim());
    const [whole, ...rest] = value
        .replace(/,/g, grouped ? '' : '.')
        .replace(/[^0-9.]/g, '')
        .split('.');
    const integer = whole.replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);

    return rest.length > 0 ? `${integer}.${rest.join('').slice(0, MAX_DECIMALS)}` : integer;
}

export function toNumber(value: string): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function gcd(a: number, b: number): number {
    let x = a;
    let y = b;

    while (y) {
        [x, y] = [y, x % y];
    }

    return x || 1;
}

/** Smallest whole-number ratio of two positive dimensions with up to four decimals. */
export function simplifyRatio(width: number, height: number): [number, number] {
    const scale = 10 ** MAX_DECIMALS;
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    const divisor = gcd(w, h);

    return [w / divisor, h / divisor];
}

export function formatDecimal(value: number, digits = MAX_DECIMALS): string {
    return String(Number(value.toFixed(digits)));
}

/**
 * The side that pairs with `side` at the same ratio. Whole-pixel inputs give a whole-pixel answer;
 * decimal inputs (inches, 2.39:1) keep their decimals.
 */
export function pairedSide(side: number, from: number, to: number): { value: number; exact: number } {
    const exact = (side * to) / from;
    const wholePixels = [side, from, to].every(Number.isInteger);
    const value = wholePixels ? Math.max(1, Math.round(exact)) : Number(exact.toFixed(MAX_DECIMALS));

    return { value, exact };
}
