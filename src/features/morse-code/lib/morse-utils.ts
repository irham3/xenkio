import { MorseOptions, MorseResult } from '../types';
import { CHAR_TO_MORSE, MORSE_TO_CHAR } from '../constants';

// Typographic characters that word processors substitute for the ones Morse knows.
const TEXT_EQUIVALENTS: Record<string, string> = {
    '‘': "'",
    '’': "'",
    '“': '"',
    '”': '"',
    '‐': '-',
    '–': '-',
    '—': '-',
    '−': '-',
    '×': 'X',
};

const MAX_REPORTED = 10;

function listSome(items: Set<string>): string {
    const all = Array.from(items);
    return all.slice(0, MAX_REPORTED).join(' ') + (all.length > MAX_REPORTED ? ' ...' : '');
}

function encodeToMorse(text: string): MorseResult {
    const skipped = new Set<string>();
    const lines = text
        // Decompose and drop accents, so "é" is sent as "E".
        .normalize('NFKD')
        .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
        .normalize('NFC')
        .toUpperCase()
        .split(/\r\n|\r|\n/);

    const output = lines
        .map((line) =>
            line
                .split(/\s+/)
                .map((word) => {
                    const codes: string[] = [];
                    for (const char of word) {
                        const morse = CHAR_TO_MORSE[TEXT_EQUIVALENTS[char] ?? char];
                        if (morse) codes.push(morse);
                        else skipped.add(char);
                    }
                    return codes.join(' ');
                })
                .filter(Boolean)
                .join(' / '),
        )
        .join('\n')
        .trim();

    if (skipped.size === 0) return { output };
    if (!output) return { output, error: `No Morse code exists for: ${listSome(skipped)}` };
    return { output, warning: `Skipped characters with no Morse code: ${listSome(skipped)}` };
}

/** Accepts the dot and dash look-alikes that keyboards and websites produce. */
export function normalizeMorse(morse: string): string {
    return morse
        .replace(/…/g, '...')
        .replace(/[·•∙⋅]/g, '.')
        .replace(/[_‐‒–—−]/g, '-')
        .replace(/\|/g, '/');
}

function decodeFromMorse(morseText: string): MorseResult {
    const normalized = normalizeMorse(morseText).trim();

    if (!/^[.\-/\s]+$/.test(normalized)) {
        return {
            output: '',
            error: 'Invalid Morse code. Use dots (.), dashes (-), spaces to separate letters, and slashes (/) to separate words.',
        };
    }

    const unknown = new Set<string>();
    const output = normalized
        .split(/\r\n|\r|\n/)
        .map((line) =>
            line
                // A slash or a gap of three or more spaces separates words.
                .split(/\/| {3,}/)
                .map((word) =>
                    word
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((code) => {
                            const char = MORSE_TO_CHAR[code];
                            if (!char) unknown.add(code);
                            return char ?? '?';
                        })
                        .join(''),
                )
                .filter(Boolean)
                .join(' '),
        )
        .join('\n');

    if (unknown.size === 0) return { output };
    return { output, warning: `Unknown codes shown as "?": ${listSome(unknown)}` };
}

export function processMorse({ mode, input }: MorseOptions): MorseResult {
    if (!input.trim()) return { output: '' };
    return mode === 'encode' ? encodeToMorse(input) : decodeFromMorse(input);
}

export interface Tone {
    /** Both in dot units. */
    start: number;
    length: number;
}

/** Standard timing: dash 3 units; gaps of 1 inside a letter, 3 between letters, 7 between words. */
export function morseTones(morse: string): Tone[] {
    const tones: Tone[] = [];
    let at = 0;
    let gap = 1;
    for (const char of normalizeMorse(morse)) {
        if (char === '.' || char === '-') {
            if (tones.length > 0) at += gap;
            const length = char === '.' ? 1 : 3;
            tones.push({ start: at, length });
            at += length;
            gap = 1;
        } else if (char === '/' || char === '\n') {
            gap = 7;
        } else {
            gap = Math.max(gap, 3);
        }
    }
    return tones;
}
