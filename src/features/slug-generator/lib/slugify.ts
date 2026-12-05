import { segmentGraphemes } from '../../word-counter/lib/segment';

export type SeparatorType = 'hyphen' | 'underscore' | 'dot';

export const SEPARATORS: Record<SeparatorType, string> = {
    hyphen: '-',
    underscore: '_',
    dot: '.',
};

// Latin letters that Unicode decomposition does not reduce to ASCII.
const LATIN_REPLACEMENTS: Record<string, string> = {
    ß: 'ss',
    ẞ: 'SS',
    æ: 'ae',
    Æ: 'AE',
    œ: 'oe',
    Œ: 'OE',
    ø: 'o',
    Ø: 'O',
    đ: 'd',
    Đ: 'D',
    ð: 'd',
    Ð: 'D',
    ł: 'l',
    Ł: 'L',
    þ: 'th',
    Þ: 'TH',
    ħ: 'h',
    Ħ: 'H',
    ı: 'i',
    ŋ: 'ng',
    Ŋ: 'NG',
};

const LATIN_REPLACEMENT_PATTERN = new RegExp(`[${Object.keys(LATIN_REPLACEMENTS).join('')}]`, 'g');

/** Keeps whole characters while staying within `maxLength` code units. */
function truncate(text: string, maxLength: number): string {
    let result = '';
    for (const { segment } of segmentGraphemes(text)) {
        if (result.length + segment.length > maxLength) break;
        result += segment;
    }
    return result;
}

export function generateSlug(text: string, separator: SeparatorType, maxLength: number, lowercase: boolean): string {
    const ascii = text
        .normalize('NFKD')
        // Accents are dropped from Latin letters only; other scripts need their marks.
        .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
        .replace(LATIN_REPLACEMENT_PATTERN, (char) => LATIN_REPLACEMENTS[char])
        .normalize('NFC')
        .replace(/['’︀-️⃣]/g, '');

    const words = (lowercase ? ascii.toLowerCase() : ascii).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? [];
    const sep = SEPARATORS[separator];
    const slug = words.join(sep);

    if (maxLength <= 0 || slug.length <= maxLength) return slug;
    const cut = truncate(slug, maxLength);
    return cut.endsWith(sep) ? cut.slice(0, -sep.length) : cut;
}
