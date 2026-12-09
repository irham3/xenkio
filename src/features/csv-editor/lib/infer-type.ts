export type InferredType = 'BOOLEAN' | 'BIGINT' | 'DOUBLE' | 'DATE' | 'TIMESTAMP' | 'VARCHAR';

export interface TypeGuess {
    type: InferredType;
    /** Non-empty values that fit the type. */
    matched: number;
    /** Non-empty values that do not fit and would become empty after a change of type. */
    failed: string[];
}

/** Text people use for "no value"; it neither confirms nor rejects a type. */
const EMPTY_TOKENS = new Set(['', 'na', 'n/a', 'null', 'none', 'nan', '-', '—']);

const isValidDate = (year: number, month: number, day: number) => {
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIMESTAMP =
    /^(\d{4})-(\d{2})-(\d{2})[ T]([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

const TESTS: [InferredType, (text: string) => boolean][] = [
    ['BOOLEAN', (text) => /^(true|false)$/i.test(text)],
    // A leading zero (ZIP codes, IDs such as 007) is kept as text, and so is anything past 18 digits.
    ['BIGINT', (text) => /^[+-]?(?:0|[1-9]\d{0,17})$/.test(text)],
    ['DOUBLE', (text) => /^[+-]?(?:(?:0|[1-9]\d*)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)],
    [
        'DATE',
        (text) => {
            const match = DATE.exec(text);
            return match !== null && isValidDate(Number(match[1]), Number(match[2]), Number(match[3]));
        },
    ],
    [
        'TIMESTAMP',
        (text) => {
            const match = TIMESTAMP.exec(text);
            return match !== null && isValidDate(Number(match[1]), Number(match[2]), Number(match[3]));
        },
    ],
];

/** Share of values allowed to miss a type before the column is called text. */
const TOLERANCE = 0.05;

/**
 * The narrowest type that fits at least 95% of the non-empty values, with the values that do not
 * fit. Used to spot a number or date column that was read as text because of a few stray entries.
 */
export function inferType(values: (string | null)[]): TypeGuess {
    const present = values
        .filter((value): value is string => value !== null)
        .map((value) => value.trim())
        .filter((value) => !EMPTY_TOKENS.has(value.toLowerCase()));
    if (present.length === 0) return { type: 'VARCHAR', matched: 0, failed: [] };

    // Fewest misfits wins, so 1, 2, 2.5 is DOUBLE rather than BIGINT with one misfit; ties go to the narrower type.
    let best: TypeGuess = { type: 'VARCHAR', matched: present.length, failed: [] };
    let bestMisses = Infinity;
    for (const [type, fits] of TESTS) {
        const failed = present.filter((value) => !fits(value));
        const acceptable = failed.length < present.length && failed.length <= present.length * TOLERANCE;
        if (acceptable && failed.length < bestMisses) {
            best = { type, matched: present.length - failed.length, failed };
            bestMisses = failed.length;
        }
    }
    return best;
}
