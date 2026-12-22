import { IdTypeDefinition, IdTypeKey, CollisionResult, RiskLevel } from '../types';

export const MAX_ID_COUNT = 1e100;

export const ID_TYPES: IdTypeDefinition[] = [
    {
        key: 'uuid-v4',
        label: 'UUID v4',
        shortLabel: 'UUID v4',
        bits: 122,
        description: '128-bit with 122 random bits (6 bits fixed for version/variant).',
        example: '550e8400-e29b-41d4-a716-446655440000',
    },
    {
        key: 'uuid-v7',
        label: 'UUID v7',
        shortLabel: 'UUID v7',
        bits: 74,
        description: '128-bit time-ordered UUID with 74 random bits per timestamp window.',
        example: '018e9b5c-5d0a-7d2f-a716-446655440000',
    },
    {
        key: 'ulid',
        label: 'ULID',
        shortLabel: 'ULID',
        bits: 80,
        description: '128-bit with 48-bit timestamp + 80 random bits per millisecond.',
        example: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
    },
    {
        key: 'nanoid-21',
        label: 'NanoID (21 chars)',
        shortLabel: 'NanoID-21',
        bits: 126,
        description: '21 characters from a 64-character alphabet ≈ 126 bits of entropy.',
        example: 'V1StGXR8_Z5jdHi6B-myT',
    },
    {
        key: 'nanoid-10',
        label: 'NanoID (10 chars)',
        shortLabel: 'NanoID-10',
        bits: 60,
        description: '10 characters from a 64-character alphabet ≈ 60 bits of entropy.',
        example: 'irCdc8_K9x',
    },
    {
        key: 'custom',
        label: 'Custom',
        shortLabel: 'Custom',
        bits: 64,
        description: 'Enter a custom bit length for any identifier scheme.',
        example: '',
    },
];

export function getIdType(key: IdTypeKey): IdTypeDefinition {
    return ID_TYPES.find((t) => t.key === key) ?? ID_TYPES[0];
}

/** Above this count the birthday approximation is accurate enough and the exact product is too slow. */
const EXACT_LIMIT = 100_000;

/**
 * Probability of at least one collision among n random IDs from N = 2^bits values.
 * Exact for small n: 1 - prod(1 - i/N). Otherwise 1 - exp(-n(n-1) / 2N).
 * log1p and expm1 keep tiny probabilities from rounding to zero.
 */
export function calcCollisionProbability(n: number, bits: number): number {
    if (n <= 1) return 0;

    const space = 2 ** bits;
    if (n > space) return 1;

    if (n > EXACT_LIMIT) return -Math.expm1(-(n / space) * ((n - 1) / 2));

    let logNoCollision = 0;
    for (let i = 1; i < n; i++) logNoCollision += Math.log1p(-i / space);
    return -Math.expm1(logNoCollision);
}

/** Smallest n whose collision probability reaches p. */
export function safeCountForProbability(p: number, bits: number): number {
    const space = 2 ** bits;
    // Positive root of n(n-1) = -2N ln(1-p).
    let n = Math.ceil((1 + Math.sqrt(1 - 8 * space * Math.log1p(-p))) / 2);

    // The approximation can be off by a step or two for small spaces.
    if (n <= EXACT_LIMIT) {
        while (n > 2 && calcCollisionProbability(n - 1, bits) >= p) n--;
        while (calcCollisionProbability(n, bits) < p) n++;
    }
    return n;
}

/** Accepts "1000000", "1,000,000" or "1e12". Returns null unless it is a whole number of at least 1. */
export function parseIdCount(input: string): number | null {
    const text = input.replace(/[,_\s]/g, '');
    if (!/^\d+(\.\d+)?(e\+?\d+)?$/i.test(text)) return null;

    const n = Number(text);
    return Number.isInteger(n) && n >= 1 && n <= MAX_ID_COUNT ? n : null;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const superscript = (n: number) =>
    String(n).replace(/[-\d]/g, (char) => (char === '-' ? '⁻' : SUPERSCRIPT[Number(char)]));

/** Format very large numbers in scientific notation, e.g. "5.32 × 10³⁶" */
export function formatScientific(n: number): string {
    if (n === 0) return '0';
    const [mantissa, exponent] = n.toExponential(2).split('e');
    return `${mantissa} × 10${superscript(Number(exponent))}`;
}

/** Format a large integer count in a human-readable way */
export function formatCount(n: number): string {
    if (n >= 1e18) return formatScientific(n);
    if (n >= 1e15) return `${(n / 1e15).toFixed(2)} quadrillion`;
    if (n >= 1e12) return `${(n / 1e12).toFixed(2)} trillion`;
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)} million`;
    return n.toLocaleString('en-US');
}

/** Format probability as readable percentage */
export function formatProbability(p: number): string {
    if (p <= 0) return '0%';
    if (p >= 1) return '100%';

    const percent = p * 100;
    if (percent > 99.99) return '>99.99%';
    if (percent < 1e-13) return `${formatScientific(percent)}%`;
    if (percent < 0.01) return `${percent.toExponential(2)}%`;
    if (percent < 1) return `${percent.toFixed(6)}%`;
    if (percent < 10) return `${percent.toFixed(4)}%`;
    return `${percent.toFixed(2)}%`;
}

function getRiskLevel(p: number): RiskLevel {
    if (p < 1e-15) return 'negligible';
    if (p < 0.001) return 'low';
    if (p < 0.1) return 'moderate';
    if (p < 0.5) return 'high';
    return 'critical';
}

/** Main entry point: compute all collision stats */
export function computeCollisionResult(n: number, bits: number): CollisionResult {
    const probability = calcCollisionProbability(n, bits);

    return {
        probability,
        probabilityPct: formatProbability(probability),
        riskLevel: getRiskLevel(probability),
        safeCount50: formatCount(safeCountForProbability(0.5, bits)),
        safeCount1pct: formatCount(safeCountForProbability(0.01, bits)),
        safeCount1in1million: formatCount(safeCountForProbability(0.000001, bits)),
        idCount: n,
        bitsOfEntropy: bits,
        spaceSize: formatScientific(2 ** bits),
    };
}
