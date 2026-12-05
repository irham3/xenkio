import type { CharInfo, NormalizationInfo, UnicodeAnalysis, UnicodeStats } from '../types';
import { UNICODE_BLOCKS } from './unicode-blocks';

export const MAX_ANALYZED_CODE_POINTS = 100_000;

function getUnicodeBlock(cp: number): string {
    let low = 0;
    let high = UNICODE_BLOCKS.length - 1;
    while (low <= high) {
        const mid = (low + high) >> 1;
        const [first, last, name] = UNICODE_BLOCKS[mid];
        if (cp < first) high = mid - 1;
        else if (cp > last) low = mid + 1;
        else return name;
    }
    return 'No Block';
}

interface CategoryResult {
    name: string;
    code: string;
    group: CharInfo['categoryGroup'];
}

function getCategory(char: string): CategoryResult {
    if (/\p{Lu}/u.test(char)) return { name: 'Uppercase Letter', code: 'Lu', group: 'letter' };
    if (/\p{Ll}/u.test(char)) return { name: 'Lowercase Letter', code: 'Ll', group: 'letter' };
    if (/\p{Lt}/u.test(char)) return { name: 'Titlecase Letter', code: 'Lt', group: 'letter' };
    if (/\p{Lm}/u.test(char)) return { name: 'Modifier Letter', code: 'Lm', group: 'letter' };
    if (/\p{Lo}/u.test(char)) return { name: 'Other Letter', code: 'Lo', group: 'letter' };
    if (/\p{Mn}/u.test(char)) return { name: 'Non-spacing Mark', code: 'Mn', group: 'other' };
    if (/\p{Mc}/u.test(char)) return { name: 'Spacing Mark', code: 'Mc', group: 'other' };
    if (/\p{Me}/u.test(char)) return { name: 'Enclosing Mark', code: 'Me', group: 'other' };
    if (/\p{Nd}/u.test(char)) return { name: 'Decimal Number', code: 'Nd', group: 'number' };
    if (/\p{Nl}/u.test(char)) return { name: 'Letter Number', code: 'Nl', group: 'number' };
    if (/\p{No}/u.test(char)) return { name: 'Other Number', code: 'No', group: 'number' };
    if (/\p{Pc}/u.test(char)) return { name: 'Connector Punct.', code: 'Pc', group: 'punctuation' };
    if (/\p{Pd}/u.test(char)) return { name: 'Dash Punctuation', code: 'Pd', group: 'punctuation' };
    if (/\p{Ps}/u.test(char)) return { name: 'Open Punctuation', code: 'Ps', group: 'punctuation' };
    if (/\p{Pe}/u.test(char)) return { name: 'Close Punctuation', code: 'Pe', group: 'punctuation' };
    if (/\p{Pi}/u.test(char)) return { name: 'Initial Punctuation', code: 'Pi', group: 'punctuation' };
    if (/\p{Pf}/u.test(char)) return { name: 'Final Punctuation', code: 'Pf', group: 'punctuation' };
    if (/\p{Po}/u.test(char)) return { name: 'Other Punctuation', code: 'Po', group: 'punctuation' };
    if (/\p{Sm}/u.test(char)) return { name: 'Math Symbol', code: 'Sm', group: 'symbol' };
    if (/\p{Sc}/u.test(char)) return { name: 'Currency Symbol', code: 'Sc', group: 'symbol' };
    if (/\p{Sk}/u.test(char)) return { name: 'Modifier Symbol', code: 'Sk', group: 'symbol' };
    if (/\p{So}/u.test(char)) return { name: 'Other Symbol', code: 'So', group: 'symbol' };
    if (/\p{Zs}/u.test(char)) return { name: 'Space Separator', code: 'Zs', group: 'separator' };
    if (/\p{Zl}/u.test(char)) return { name: 'Line Separator', code: 'Zl', group: 'separator' };
    if (/\p{Zp}/u.test(char)) return { name: 'Paragraph Sep.', code: 'Zp', group: 'separator' };
    if (/\p{Cc}/u.test(char)) return { name: 'Control', code: 'Cc', group: 'control' };
    if (/\p{Cf}/u.test(char)) return { name: 'Format', code: 'Cf', group: 'control' };
    if (/\p{Cs}/u.test(char)) return { name: 'Lone Surrogate', code: 'Cs', group: 'control' };
    if (/\p{Co}/u.test(char)) return { name: 'Private Use', code: 'Co', group: 'other' };
    return { name: 'Unassigned', code: 'Cn', group: 'other' };
}

// Well-known special / invisible characters
const SPECIAL_CHARS: Record<number, string> = {
    0x0000: 'NULL',
    0x0008: 'Backspace',
    0x0009: 'Horizontal Tab',
    0x000a: 'Line Feed (LF)',
    0x000d: 'Carriage Return (CR)',
    0x001b: 'Escape',
    0x0020: 'Space',
    0x00a0: 'Non-Breaking Space',
    0x00ad: 'Soft Hyphen',
    0x034f: 'Combining Grapheme Joiner',
    0x061c: 'Arabic Letter Mark',
    0x115f: 'Hangul Choseong Filler',
    0x1160: 'Hangul Jungseong Filler',
    0x180e: 'Mongolian Vowel Separator',
    0x2002: 'En Space',
    0x2003: 'Em Space',
    0x2009: 'Thin Space',
    0x200b: 'Zero Width Space',
    0x200c: 'Zero Width Non-Joiner',
    0x200d: 'Zero Width Joiner',
    0x200e: 'Left-to-Right Mark',
    0x200f: 'Right-to-Left Mark',
    0x2028: 'Line Separator',
    0x2029: 'Paragraph Separator',
    0x202a: 'Left-to-Right Embedding',
    0x202b: 'Right-to-Left Embedding',
    0x202c: 'Pop Directional Formatting',
    0x202d: 'Left-to-Right Override',
    0x202e: 'Right-to-Left Override',
    0x202f: 'Narrow No-Break Space',
    0x2060: 'Word Joiner',
    0x2061: 'Function Application',
    0x2062: 'Invisible Times',
    0x2063: 'Invisible Separator',
    0x2064: 'Invisible Plus',
    0x2066: 'Left-to-Right Isolate',
    0x2067: 'Right-to-Left Isolate',
    0x2068: 'First Strong Isolate',
    0x2069: 'Pop Directional Isolate',
    0x206a: 'Inhibit Symmetric Swapping',
    0x206b: 'Activate Symmetric Swapping',
    0x206c: 'Inhibit Arabic Form Shaping',
    0x206d: 'Activate Arabic Form Shaping',
    0x206e: 'National Digit Shapes',
    0x206f: 'Nominal Digit Shapes',
    0x3000: 'Ideographic Space',
    0x3164: 'Hangul Filler',
    0xfe0e: 'Variation Selector-15 (text)',
    0xfe0f: 'Variation Selector-16 (emoji)',
    0xfeff: 'Byte Order Mark / Zero Width No-Break Space',
    0xffa0: 'Halfwidth Hangul Filler',
    0xfffd: 'Replacement Character',
};

// Space, tab and line breaks are expected in any text, so they are not flagged.
const ORDINARY_WHITESPACE = new Set([0x09, 0x0a, 0x0d, 0x20]);
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Z}\p{Default_Ignorable_Code_Point}]/u;

/** Short visible stand-in for characters that would render as nothing or reorder the page. */
export function getDisplayChar(char: string): { text: string; isPlaceholder: boolean } {
    const names: Record<string, string> = { ' ': 'SP', '\t': 'TAB', '\n': 'LF', '\r': 'CR' };
    if (INVISIBLE.test(char)) return { text: names[char] ?? '·', isPlaceholder: true };
    // Combining marks need a base to sit on.
    return { text: /\p{M}/u.test(char) ? `◌${char}` : char, isPlaceholder: false };
}

function toUtf16Units(cp: number): number[] {
    if (cp < 0x10000) return [cp];
    const adjusted = cp - 0x10000;
    return [0xd800 + (adjusted >> 10), 0xdc00 + (adjusted & 0x3ff)];
}

export function formatCodePoint(cp: number): string {
    const hex = cp.toString(16).toUpperCase().padStart(4, '0');
    return `U+${hex}`;
}

function describeCodePoint(char: string): Omit<CharInfo, 'index'> {
    const cp = char.codePointAt(0) ?? 0;
    const cat = getCategory(char);
    const name = SPECIAL_CHARS[cp] ?? '';
    const isSpecial = !ORDINARY_WHITESPACE.has(cp) && (name !== '' || INVISIBLE.test(char));

    return {
        char,
        codePoint: cp,
        codePointHex: formatCodePoint(cp),
        // TextEncoder writes a lone surrogate as U+FFFD, as any real UTF-8 encoder does.
        utf8Bytes: Array.from(encoder.encode(char)),
        utf16Units: toUtf16Units(cp),
        category: cat.name,
        categoryCode: cat.code,
        categoryGroup: cat.group,
        block: getUnicodeBlock(cp),
        isASCII: cp <= 0x7f,
        isSpecial,
        specialNote: name || (isSpecial ? cat.name : ''),
    };
}

const encoder = new TextEncoder();

export function analyzeText(input: string): UnicodeAnalysis {
    const chars: CharInfo[] = [];
    const byCategory: Record<string, number> = {};
    const cache = new Map<string, Omit<CharInfo, 'index'>>();
    let asciiCount = 0;
    let specialCount = 0;
    let analyzedLength = 0;

    // Iterate over actual Unicode code points (handles surrogate pairs)
    for (const char of input) {
        if (chars.length === MAX_ANALYZED_CODE_POINTS) break;

        let info = cache.get(char);
        if (!info) {
            info = describeCodePoint(char);
            cache.set(char, info);
        }

        chars.push({ index: chars.length, ...info });
        analyzedLength += char.length;
        byCategory[info.categoryGroup] = (byCategory[info.categoryGroup] ?? 0) + 1;
        if (info.isASCII) asciiCount++;
        if (info.isSpecial) specialCount++;
    }

    const text = input.slice(0, analyzedLength);
    let graphemeCount = 0;
    const graphemes = new Intl.Segmenter().segment(text)[Symbol.iterator]();
    while (!graphemes.next().done) graphemeCount++;

    const uniqueCodePoints = new Set(chars.map((c) => c.codePoint)).size;
    const utf8ByteCount = chars.reduce((s, c) => s + c.utf8Bytes.length, 0);
    const utf16ByteCount = chars.reduce((s, c) => s + c.utf16Units.length * 2, 0);

    const stats: UnicodeStats = {
        totalCodePoints: chars.length,
        graphemeCount,
        uniqueCodePoints,
        asciiCount,
        nonAsciiCount: chars.length - asciiCount,
        specialCount,
        utf8ByteCount,
        utf16ByteCount,
        byCategory,
    };

    const normForms: Array<{ form: NormalizationInfo['form']; label: string; description: string }> = [
        {
            form: 'NFC',
            label: 'NFC',
            description: 'Canonical Decomposition, followed by Canonical Composition. Preferred for web/storage.',
        },
        {
            form: 'NFD',
            label: 'NFD',
            description: 'Canonical Decomposition. Splits accented characters into base + combining marks.',
        },
        {
            form: 'NFKC',
            label: 'NFKC',
            description: 'Compatibility Decomposition + Canonical Composition. Normalizes lookalikes (ﬁ → fi).',
        },
        {
            form: 'NFKD',
            label: 'NFKD',
            description: 'Compatibility Decomposition. Most aggressive: decomposes and removes visual variants.',
        },
    ];

    const normalizations: NormalizationInfo[] = normForms.map(({ form, label, description }) => {
        const result = text.normalize(form);
        const cps: string[] = [];
        for (const c of result) {
            cps.push(formatCodePoint(c.codePointAt(0) ?? 0));
        }
        return {
            form,
            label,
            description,
            result,
            changed: result !== text,
            codePoints: cps,
        };
    });

    const isAlreadyNFC = text.normalize('NFC') === text;

    return { input: text, chars, stats, normalizations, isAlreadyNFC, truncated: analyzedLength < input.length };
}

export function formatHexBytes(bytes: number[]): string {
    return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

export function getCodePointsList(chars: CharInfo[], separator: string): string {
    return chars.map((c) => c.codePointHex).join(separator);
}
