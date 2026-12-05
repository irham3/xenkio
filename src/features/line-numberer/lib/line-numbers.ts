export type LineNumberAction = 'add' | 'remove';
export type LineNumberFormat =
    | 'decimal-dot'
    | 'decimal-paren'
    | 'decimal-colon'
    | 'bracketed'
    | 'pipe'
    | 'padded-dot'
    | 'upper-alpha'
    | 'lower-alpha'
    | 'upper-roman'
    | 'lower-roman';

export interface TransformOptions {
    startAt: number;
    skipBlank: boolean;
}

export interface TransformResult {
    output: string;
    lineCount: number;
    changedLines: number;
}

// Caps the Roman numeral length, which grows by one "M" per thousand.
export const MAX_START = 999_999;

export function getLineParts(text: string) {
    const lines = text.split(/\r\n|\r|\n/);
    const hasTrailingNewline = lines.length > 1 && lines[lines.length - 1] === '';
    if (hasTrailingNewline) lines.pop();

    return { lines, hasTrailingNewline };
}

function toAlphabeticNumber(value: number) {
    let result = '';
    let rest = value;

    while (rest > 0) {
        rest -= 1;
        result = String.fromCharCode(65 + (rest % 26)) + result;
        rest = Math.floor(rest / 26);
    }

    return result;
}

const NUMERALS: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
];

function toRomanNumeral(value: number) {
    let result = '';
    let rest = value;

    for (const [number, numeral] of NUMERALS) {
        while (rest >= number) {
            result += numeral;
            rest -= number;
        }
    }

    return result;
}

function formatLinePrefix(number: number, width: number, format: LineNumberFormat) {
    switch (format) {
        case 'decimal-dot':
            return `${number}. `;
        case 'decimal-paren':
            return `${number}) `;
        case 'decimal-colon':
            return `${number}: `;
        case 'bracketed':
            return `[${number}] `;
        case 'pipe':
            return `${number} | `;
        case 'padded-dot':
            return `${String(number).padStart(width, '0')}. `;
        case 'upper-alpha':
            return `${toAlphabeticNumber(number)}. `;
        case 'lower-alpha':
            return `${toAlphabeticNumber(number).toLowerCase()}. `;
        case 'upper-roman':
            return `${toRomanNumeral(number)}. `;
        case 'lower-roman':
            return `${toRomanNumeral(number).toLowerCase()}. `;
    }
}

function addLineNumbers(lines: string[], format: LineNumberFormat, { startAt, skipBlank }: TransformOptions) {
    const isNumbered = (line: string) => !skipBlank || line.trim() !== '';
    const count = lines.filter(isNumbered).length;
    // Letters and Roman numerals have no zero.
    const min = format.endsWith('alpha') || format.endsWith('roman') ? 1 : 0;
    const first = Math.min(MAX_START, Math.max(min, Math.trunc(startAt) || 0));
    const width = Math.max(2, String(first + count - 1).length);
    let next = first;

    return {
        lines: lines.map((line) => (isNumbered(line) ? `${formatLinePrefix(next++, width, format)}${line}` : line)),
        changed: count,
    };
}

// Digits with punctuation are unambiguous as long as a space (or nothing) follows,
// which keeps "3.14", "10:30" and timestamps intact.
const PUNCTUATED = /^[ \t]*(?:(?:\[\d+\]|\d+[ \t]*[.):\]])(?=[ \t]|$)|\d+[ \t]*\|)[ \t]?/;
// Letters and bare gutter numbers also start ordinary prose and code ("Dr. Smith",
// "2024 was"), so they only count when a neighbouring line continues the sequence.
const LETTERED = /^[ \t]*(?:\[([A-Z]+|[a-z]+)\]|([A-Z]+|[a-z]+)[.)])(?=[ \t]|$)[ \t]?/;
const GUTTER = /^[ \t]*(\d+)(?:\t| {1,2}|$)/;

interface Candidate {
    index: number;
    length: number;
    values: number[];
}

function letterValues(token: string): number[] {
    const upper = token.toUpperCase();
    const values: number[] = [];

    if (upper.length <= 3) {
        values.push([...upper].reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0));
    }

    if (/^M*(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/.test(upper)) {
        const digits: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
        values.push(
            [...upper].reduce(
                (sum, char, i) => sum + (digits[char] < (digits[upper[i + 1]] ?? 0) ? -digits[char] : digits[char]),
                0,
            ),
        );
    }

    return values;
}

function sequencePrefixes(lines: string[], pattern: RegExp, toValues: (token: string) => number[]) {
    const candidates: Candidate[] = [];

    lines.forEach((line, index) => {
        const match = line.match(pattern);
        if (match) candidates.push({ index, length: match[0].length, values: toValues(match[1] ?? match[2]) });
    });

    const follows = (a: Candidate | undefined, b: Candidate | undefined) =>
        !!a && !!b && a.values.some((value) => b.values.includes(value + 1));

    return new Map(
        candidates
            .filter((c, i) => follows(candidates[i - 1], c) || follows(c, candidates[i + 1]))
            .map((c) => [c.index, c.length]),
    );
}

function removeLineNumbers(lines: string[]) {
    const lettered = sequencePrefixes(lines, LETTERED, letterValues);
    const gutter = sequencePrefixes(lines, GUTTER, (token) => [Number(token)]);
    let changed = 0;

    const stripped = lines.map((line, index) => {
        const length = line.match(PUNCTUATED)?.[0].length ?? lettered.get(index) ?? gutter.get(index);
        if (!length) return line;
        changed++;
        return line.slice(length);
    });

    return { lines: stripped, changed };
}

export function transformText(
    input: string,
    action: LineNumberAction,
    format: LineNumberFormat,
    options: TransformOptions = { startAt: 1, skipBlank: false },
): TransformResult {
    const { lines, hasTrailingNewline } = getLineParts(input);
    const result = action === 'add' ? addLineNumbers(lines, format, options) : removeLineNumbers(lines);

    return {
        output: `${result.lines.join('\n')}${hasTrailingNewline ? '\n' : ''}`,
        lineCount: lines.length,
        changedLines: result.changed,
    };
}
