export type ComplexityClass =
    | 'O(1)'
    | 'O(log n)'
    | 'O(n)'
    | 'O(n log n)'
    | 'O(n²)'
    | 'O(n³)'
    | 'O(2ⁿ)'
    | 'O(n!)';

export interface Complexity {
    label: string;
    /** Closest entry of the reference table, used for colour, rating and bar width. */
    tier: ComplexityClass | 'Unknown';
}

/** n^n * log^log n, base^n, n!, or "cannot be determined". */
export type Growth =
    | { kind: 'poly'; n: number; log: number }
    | { kind: 'exp'; base: number }
    | { kind: 'factorial' }
    | { kind: 'unknown' };

export const poly = (n: number, log = 0): Growth => ({ kind: 'poly', n, log });
export const CONSTANT = poly(0);
export const LOGARITHMIC = poly(0, 1);
export const LINEAR = poly(1);
export const UNKNOWN: Growth = { kind: 'unknown' };

const KIND_ORDER: Record<Growth['kind'], number> = { poly: 0, exp: 1, factorial: 2, unknown: 3 };

export function isConstant(growth: Growth): boolean {
    return growth.kind === 'poly' && growth.n === 0 && growth.log === 0;
}

/** The faster-growing of the two. An unknown part makes the whole unknown. */
export function maxGrowth(a: Growth, b: Growth): Growth {
    if (a.kind === 'poly' && b.kind === 'poly') {
        return a.n > b.n || (a.n === b.n && a.log >= b.log) ? a : b;
    }
    if (a.kind === 'exp' && b.kind === 'exp') return a.base >= b.base ? a : b;
    return KIND_ORDER[a.kind] >= KIND_ORDER[b.kind] ? a : b;
}

/** Cost of nesting: polynomial factors multiply; faster classes absorb them. */
export function multiply(a: Growth, b: Growth): Growth {
    if (a.kind === 'poly' && b.kind === 'poly') return poly(a.n + b.n, a.log + b.log);
    return maxGrowth(a, b);
}

const SUPERSCRIPT: Record<number, string> = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };

function power(base: string, exponent: number): string {
    if (exponent === 1) return base;
    return SUPERSCRIPT[exponent] ? `${base}${SUPERSCRIPT[exponent]}` : `${base}^${Number(exponent.toFixed(2))}`;
}

function describePoly(n: number, log: number): Complexity {
    const parts: string[] = [];
    if (n === 0.5) parts.push('√n');
    else if (n > 0) parts.push(power('n', n));
    if (log > 0) parts.push(`${power('log', log)} n`);

    let tier: ComplexityClass;
    if (n === 0) tier = log === 0 ? 'O(1)' : 'O(log n)';
    else if (n < 1 || (n === 1 && log === 0)) tier = 'O(n)';
    else if (n < 2) tier = 'O(n log n)';
    else tier = n < 3 ? 'O(n²)' : 'O(n³)';

    return { label: `O(${parts.join(' ') || '1'})`, tier };
}

export function describe(growth: Growth): Complexity {
    switch (growth.kind) {
        case 'poly':
            return describePoly(growth.n, growth.log);
        case 'exp':
            return { label: growth.base === 2 ? 'O(2ⁿ)' : `O(${growth.base}ⁿ)`, tier: 'O(2ⁿ)' };
        case 'factorial':
            return { label: 'O(n!)', tier: 'O(n!)' };
        case 'unknown':
            return { label: 'Unknown', tier: 'Unknown' };
    }
}
