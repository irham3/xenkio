export const MIN_VALUE = 1;
export const MAX_VALUE = 3999;

const SYMBOLS: [string, number][] = [
    ['M', 1000],
    ['CM', 900],
    ['D', 500],
    ['CD', 400],
    ['C', 100],
    ['XC', 90],
    ['L', 50],
    ['XL', 40],
    ['X', 10],
    ['IX', 9],
    ['V', 5],
    ['IV', 4],
    ['I', 1],
];

/** Only the standard spelling of each value: no IIII, no VX, no IC. */
const STANDARD = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export type Conversion<T> = { value: T } | { error: string };

export function toRoman(text: string): Conversion<string> {
    const number = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
    if (!(number >= MIN_VALUE && number <= MAX_VALUE)) {
        return { error: `Enter a whole number from ${MIN_VALUE} to ${MAX_VALUE}.` };
    }
    let rest = number;
    let roman = '';
    for (const [symbol, amount] of SYMBOLS) {
        for (; rest >= amount; rest -= amount) roman += symbol;
    }
    return { value: roman };
}

export function fromRoman(text: string): Conversion<number> {
    const roman = text.trim().toUpperCase();
    if (!/^[IVXLCDM]+$/.test(roman)) return { error: 'Use only the letters I, V, X, L, C, D and M.' };
    if (!STANDARD.test(roman)) {
        return { error: `${roman} is not a standard Roman numeral. For example, 4 is IV, not IIII.` };
    }
    let rest = roman;
    let total = 0;
    for (const [symbol, amount] of SYMBOLS) {
        for (; rest.startsWith(symbol); rest = rest.slice(symbol.length)) total += amount;
    }
    return { value: total };
}
