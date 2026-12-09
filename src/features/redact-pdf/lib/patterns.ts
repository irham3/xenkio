/** A run of characters to redact in one string, end exclusive. */
export interface TextMatch {
    start: number;
    end: number;
    text: string;
}

export type PresetId = 'email' | 'phone' | 'card' | 'iban' | 'nik' | 'npwp' | 'date' | 'url';

export interface Preset {
    id: PresetId;
    label: string;
    hint: string;
}

export const PRESETS: Preset[] = [
    { id: 'email', label: 'Email addresses', hint: 'name@example.com' },
    { id: 'phone', label: 'Phone numbers', hint: '+62 812-3456-7890, (555) 123-4567' },
    { id: 'card', label: 'Card numbers', hint: 'Only numbers that pass the Luhn check' },
    { id: 'iban', label: 'IBANs', hint: 'Only numbers with a valid check digit' },
    { id: 'nik', label: 'NIK (Indonesian ID)', hint: '16 digits with a valid region and birth date' },
    { id: 'npwp', label: 'NPWP (Indonesian tax ID)', hint: '09.254.294.3-407.000, or 15 digits in a row' },
    { id: 'date', label: 'Dates', hint: '12/03/2024, 2024-03-12, 12 March 2024' },
    { id: 'url', label: 'Web addresses', hint: 'https://… and www.…' },
];

const digitsOf = (text: string) => text.replace(/\D/g, '');

/** The Luhn check used by payment cards. */
export function passesLuhn(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
        let n = Number(digits[digits.length - 1 - i]);
        if (i % 2 === 1) {
            n *= 2;
            if (n > 9) n -= 9;
        }
        sum += n;
    }
    return digits.length > 0 && sum % 10 === 0;
}

/** ISO 13616: move the first four characters to the end, letters become 10 to 35, remainder 97 must be 1. */
export function passesIbanCheck(iban: string): boolean {
    const compact = iban.replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(compact)) return false;
    const moved = compact.slice(4) + compact.slice(0, 4);
    let remainder = 0;
    for (const char of moved) {
        const value = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
        for (const digit of value) remainder = (remainder * 10 + Number(digit)) % 97;
    }
    return remainder === 1;
}

/**
 * NIK: 2 digit province (11 to 94), 4 digit regency and district, birth date as DDMMYY with 40
 * added to the day for women, then a 4 digit serial that is never 0000.
 */
export function isPlausibleNik(digits: string): boolean {
    if (!/^\d{16}$/.test(digits)) return false;
    const province = Number(digits.slice(0, 2));
    const rawDay = Number(digits.slice(6, 8));
    const day = rawDay > 40 ? rawDay - 40 : rawDay;
    const month = Number(digits.slice(8, 10));
    return (
        province >= 11 &&
        province <= 94 &&
        day >= 1 &&
        day <= 31 &&
        month >= 1 &&
        month <= 12 &&
        digits.slice(12) !== '0000'
    );
}

const MONTHS = [
    'jan(?:uary|uari)?',
    'feb(?:ruary|ruari)?',
    'mar(?:ch|et)?',
    'apr(?:il)?',
    'may|mei',
    'jun(?:e|i)?',
    'jul(?:y|i)?',
    'aug(?:ust)?|agu(?:stus)?|agt',
    'sep(?:t(?:ember)?)?',
    'o[ck]t(?:ober)?',
    'nov(?:ember)?',
    'de[cs](?:ember)?',
].join('|');

const validDayMonth = (day: number, month: number) => day >= 1 && day <= 31 && month >= 1 && month <= 12;

function isDate(text: string): boolean {
    const numeric = text.match(/^(\d{1,4})[/.-](\d{1,2})[/.-](\d{2,4})$/);
    if (!numeric) return true; // Written months are checked by the pattern itself.
    const [, a, b, c] = numeric;
    if (a.length === 4) return validDayMonth(Number(c), Number(b));
    // Day first or month first: either reading has to make sense.
    return validDayMonth(Number(a), Number(b)) || validDayMonth(Number(b), Number(a));
}

function isPhone(text: string): boolean {
    const digits = digitsOf(text);
    if (digits.length < 9 || digits.length > 15) return false;
    if (/^\d+$/.test(text)) return /^0\d{8,12}$/.test(text);
    return /^[+(0]/.test(text) || /^\d{3}[\s.-]\d{3}[\s.-]\d{4}$/.test(text);
}

interface Rule {
    pattern: RegExp;
    accept: (text: string) => boolean;
    /** Tries shorter matches, ending at a space, when the whole one fails `accept`. */
    trim?: boolean;
}

/** Digits are bounded by lookarounds, not \b, so "ID:3201..." still matches. */
const RULES: Record<PresetId, Rule> = {
    email: { pattern: /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi, accept: () => true },
    phone: {
        pattern: /(?<![\w+])(?:\+\d{1,3}[\s.-]?)?(?:\(\d{1,5}\)[\s.-]?)?\d{2,5}(?:[\s.-]?\d{2,5}){1,4}(?![\w])/g,
        accept: isPhone,
    },
    card: {
        pattern: /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g,
        accept: (text) => {
            const digits = digitsOf(text);
            return digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
        },
    },
    // Upper case only: grouped IBANs are followed by words, which a case-blind pattern would swallow.
    iban: {
        pattern: /(?<![A-Z0-9])[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}(?![A-Z0-9])/g,
        accept: passesIbanCheck,
        trim: true,
    },
    nik: { pattern: /(?<!\d)\d{16}(?!\d)/g, accept: isPlausibleNik },
    npwp: { pattern: /(?<!\d)(?:\d{2}\.\d{3}\.\d{3}\.\d-\d{3}\.\d{3}|\d{15})(?!\d)/g, accept: () => true },
    date: {
        pattern: new RegExp(
            [
                String.raw`(?<!\d)\d{4}[/.-]\d{1,2}[/.-]\d{1,2}(?!\d)`,
                String.raw`(?<!\d)\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}(?!\d)`,
                String.raw`(?<!\d)\d{1,2}(?:st|nd|rd|th)?\s+(?:${MONTHS})\.?,?\s+\d{4}(?!\d)`,
                String.raw`\b(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}(?!\d)`,
            ].join('|'),
            'gi',
        ),
        accept: isDate,
    },
    url: { pattern: /\b(?:https?:\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)\]]/gi, accept: () => true },
};

/** The longest acceptable prefix of `match`: the whole of it, or with `trim` one ending before a space. */
function fit(match: string, accept: (text: string) => boolean, trim: boolean): string | null {
    if (accept(match)) return match;
    if (!trim) return null;
    for (let end = match.lastIndexOf(' '); end > 0; end = match.lastIndexOf(' ', end - 1)) {
        if (accept(match.slice(0, end))) return match.slice(0, end);
    }
    return null;
}

function collect(text: string, pattern: RegExp, accept: (match: string) => boolean, trim = false): TextMatch[] {
    const found: TextMatch[] = [];
    for (const m of text.matchAll(pattern)) {
        const kept = fit(m[0], accept, trim);
        if (kept) found.push({ start: m.index, end: m.index + kept.length, text: kept });
    }
    return found;
}

export function matchPreset(text: string, id: PresetId): TextMatch[] {
    const { pattern, accept, trim } = RULES[id];
    return collect(text, new RegExp(pattern.source, pattern.flags), accept, trim);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Every case-insensitive occurrence of `term`. Runs of spaces in the term match any run of white
 * space, since a PDF often stores a gap where the reader sees one space.
 */
export function matchTerm(text: string, term: string, wholeWord = false): TextMatch[] {
    const words = term.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const body = words.map(escapeRegExp).join('\\s+');
    const source = wholeWord ? `(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])` : body;
    return collect(text, new RegExp(source, 'giu'), () => true);
}

/** Splits a typed list of words or phrases on commas and new lines. */
export const parseTerms = (input: string) => [
    ...new Set(
        input
            .split(/[,\n]/)
            .map((term) => term.trim())
            .filter((term) => term.length > 0),
    ),
];
