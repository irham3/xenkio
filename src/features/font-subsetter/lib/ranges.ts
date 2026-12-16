// The "latin" and "latin-ext" ranges web font services use
const LATIN =
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXTENDED = `${LATIN}, U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF`;

export const PRESETS = [
    { value: 'latin', label: 'Latin', ranges: LATIN },
    { value: 'latin-ext', label: 'Latin Extended', ranges: LATIN_EXTENDED },
    { value: 'custom', label: 'Custom text or ranges', ranges: '' },
    { value: 'all', label: 'All characters (convert only)', ranges: '' },
] as const;

export type Preset = (typeof PRESETS)[number]['value'];

/** Reads `U+0041-005A, U+00E9`; the `U+` is optional. */
export function parseRanges(input: string): number[] {
    const found: number[] = [];
    for (const part of input.split(/[,;\s]+/).filter(Boolean)) {
        const match = /^(?:U\+)?([0-9a-f]{1,6})(?:-(?:U\+)?([0-9a-f]{1,6}))?$/i.exec(part);
        const start = match ? parseInt(match[1], 16) : NaN;
        const end = match?.[2] ? parseInt(match[2], 16) : start;
        if (!match || start > end || end > 0x10ffff) {
            throw new Error(`"${part}" is not a Unicode range. Write it like U+0041-005A.`);
        }
        for (let code = start; code <= end; code++) found.push(code);
    }
    return found;
}

/** The characters to keep, or null to keep the font whole. */
export function wanted(preset: Preset, text: string, ranges: string): number[] | null {
    if (preset === 'all') return null;
    if (preset !== 'custom') return parseRanges(PRESETS.find((p) => p.value === preset)?.ranges ?? '');
    const codes = [...parseRanges(ranges), ...Array.from(text, (c) => c.codePointAt(0) ?? 0)];
    if (!codes.length) throw new Error('Type the text or the Unicode ranges to keep.');
    return codes;
}
