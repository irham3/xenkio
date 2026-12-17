/** Reading the machine readable zone of a passport (ICAO Doc 9303, type TD3: two lines of 44 characters). */

const LENGTH = 44;
const WEIGHTS = [7, 3, 1];

/** Letters OCR often reads in place of digits, and the other way round. */
const TO_DIGIT: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8' };
const TO_LETTER: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B' };

export type MrzCheck = 'documentNumber' | 'birthDate' | 'expiryDate' | 'personalNumber' | 'composite';

export interface MrzResult {
    documentType: string;
    issuingState: string;
    surname: string;
    givenNames: string;
    documentNumber: string;
    nationality: string;
    /** ISO date (yyyy-mm-dd), or empty when the digits are not a date. */
    birthDate: string;
    /** M, F or X (unspecified). */
    sex: string;
    expiryDate: string;
    personalNumber: string;
    /** The check digits printed in the MRZ, kept so that edited fields can be checked again. */
    digits: Record<MrzCheck, string>;
    checks: Record<MrzCheck, boolean>;
}

const value = (char: string) => {
    if (char >= '0' && char <= '9') return Number(char);
    if (char >= 'A' && char <= 'Z') return char.charCodeAt(0) - 55;
    return 0;
};

export function checkDigit(text: string): number {
    let sum = 0;
    for (let i = 0; i < text.length; i++) sum += value(text[i]) * WEIGHTS[i % 3];
    return sum % 10;
}

/** True when `digit` is the check digit of `text`. An empty field (all `<`) may also carry `<` as its check. */
export function passes(text: string, digit: string): boolean {
    if (digit === '<') return /^<*$/.test(text);
    return String(checkDigit(text)) === digit;
}

const clean = (line: string) =>
    line
        .toUpperCase()
        .replace(/[«‹]/g, '<')
        .replace(/[^A-Z0-9<]/g, '');

const swap = (text: string, map: Record<string, string>) => [...text].map((c) => map[c] ?? c).join('');

/** Line 2 with letters in its digit-only places read as the digits they resemble, and digits in its letter places as letters. */
function repairLine2(line: string): string {
    const chars = [...line];
    const digits = [9, ...range(13, 20), ...range(21, 28), 42, 43];
    for (const i of digits) chars[i] = TO_DIGIT[chars[i]] ?? chars[i];
    for (const i of range(10, 13)) chars[i] = TO_LETTER[chars[i]] ?? chars[i];
    return chars.join('');
}

function range(from: number, to: number) {
    return Array.from({ length: to - from }, (_, i) => from + i);
}

function lineChecks(line: string): Record<MrzCheck, boolean> {
    return {
        documentNumber: passes(line.slice(0, 9), line[9]),
        birthDate: passes(line.slice(13, 19), line[19]),
        expiryDate: passes(line.slice(21, 27), line[27]),
        personalNumber: passes(line.slice(28, 42), line[42]),
        composite: passes(line.slice(0, 10) + line.slice(13, 20) + line.slice(21, 43), line[43]),
    };
}

const score = (line: string) => Object.values(lineChecks(repairLine2(line))).filter(Boolean).length;

/** The 44 characters of a line read a few characters too long or short: the window that passes the most checks. */
function fitLine2(line: string): string {
    if (line.length <= LENGTH) return line.padEnd(LENGTH, '<');
    let best = line.slice(0, LENGTH);
    for (let start = 1; start + LENGTH <= line.length; start++) {
        const window = line.slice(start, start + LENGTH);
        if (score(window) > score(best)) best = window;
    }
    return best;
}

/** Line 1 starts at the `P` of the document type; anything OCR read before it is noise from the page edge. */
function fitLine1(line: string): string {
    const start = line.search(/P[A-Z<][A-Z<]{3}/);
    return (start > 0 ? line.slice(start) : line).slice(0, LENGTH).padEnd(LENGTH, '<');
}

/** The two MRZ lines in OCR text, or null when there are none. */
export function findMrzLines(text: string): [string, string] | null {
    const lines = text
        .split(/\r?\n/)
        .map(clean)
        .filter((line) => line.length >= LENGTH - 4 && line.length <= LENGTH + 6);
    for (let i = 0; i + 1 < lines.length; i++) {
        if (/P[A-Z<][A-Z<]{3}/.test(lines[i]) && /^[A-Z0-9<]+$/.test(lines[i + 1])) {
            return [fitLine1(lines[i]), fitLine2(lines[i + 1])];
        }
    }
    return null;
}

/** yymmdd to yyyy-mm-dd. Birth dates in the future belong to the previous century; expiry dates never do. */
export function mrzDate(yymmdd: string, kind: 'birth' | 'expiry', today = new Date()): string {
    if (!/^\d{6}$/.test(yymmdd)) return '';
    const [yy, mm, dd] = [0, 2, 4].map((i) => Number(yymmdd.slice(i, i + 2)));
    const thisYear = today.getFullYear() % 100;
    const year = (kind === 'birth' && yy > thisYear ? 1900 : 2000) + yy;
    const date = new Date(Date.UTC(year, mm - 1, dd));
    if (date.getUTCMonth() !== mm - 1 || date.getUTCDate() !== dd) return '';
    return date.toISOString().slice(0, 10);
}

const words = (text: string) => text.replace(/<+/g, ' ').trim();

export function parseTd3(line1: string, line2: string, today = new Date()): MrzResult {
    const first = line1.padEnd(LENGTH, '<').slice(0, LENGTH);
    const second = repairLine2(line2.padEnd(LENGTH, '<').slice(0, LENGTH));
    const [surname, ...given] = first.slice(5).split('<<');
    const sex = second[20];
    return {
        documentType: words(first.slice(0, 2)),
        issuingState: words(swap(first.slice(2, 5), TO_LETTER)),
        surname: words(surname),
        givenNames: words(given.find((part) => part.replace(/</g, '') !== '') ?? ''),
        documentNumber: words(second.slice(0, 9)),
        nationality: words(second.slice(10, 13)),
        birthDate: mrzDate(second.slice(13, 19), 'birth', today),
        sex: sex === 'M' || sex === 'F' ? sex : 'X',
        expiryDate: mrzDate(second.slice(21, 27), 'expiry', today),
        personalNumber: words(second.slice(28, 42)),
        digits: {
            documentNumber: second[9],
            birthDate: second[19],
            expiryDate: second[27],
            personalNumber: second[42],
            composite: second[43],
        },
        checks: lineChecks(second),
    };
}

const field = (text: string, size: number) =>
    text
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '<')
        .padEnd(size, '<')
        .slice(0, size);
const yymmdd = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.slice(2).replace(/-/g, '') : '<<<<<<');

/** The checks again, after the person edited fields: line 2 is rebuilt from the fields and the printed check digits. */
export function recheck(result: MrzResult): Record<MrzCheck, boolean> {
    const { digits } = result;
    const sex = result.sex === 'M' || result.sex === 'F' ? result.sex : '<';
    const line =
        field(result.documentNumber, 9) +
        digits.documentNumber +
        field(result.nationality, 3) +
        yymmdd(result.birthDate) +
        digits.birthDate +
        sex +
        yymmdd(result.expiryDate) +
        digits.expiryDate +
        field(result.personalNumber, 14) +
        digits.personalNumber +
        digits.composite;
    return lineChecks(line);
}
