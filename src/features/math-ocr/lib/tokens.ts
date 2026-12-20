/**
 * Turns token ids back into text for a byte-level (RoBERTa style) vocabulary, where every byte is spelled
 * as a printable character.
 */
const PRINTABLE = [
    [0x21, 0x7e],
    [0xa1, 0xac],
    [0xae, 0xff],
];

function byteForCharacter(): Map<string, number> {
    const bytes = new Map<string, number>();
    let unprintable = 0;
    for (let byte = 0; byte < 256; byte++) {
        const printable = PRINTABLE.some(([from, to]) => byte >= from && byte <= to);
        bytes.set(String.fromCharCode(printable ? byte : 256 + unprintable++), byte);
    }
    return bytes;
}

export function decodeTokens(vocabulary: Record<string, number>, ids: number[]): string {
    const words = new Map(Object.entries(vocabulary).map(([word, id]) => [id, word]));
    const bytes = byteForCharacter();
    const spelled = ids.map((id) => words.get(id) ?? '').join('');
    return new TextDecoder().decode(Uint8Array.from(spelled, (character) => bytes.get(character) ?? 32)).trim();
}

// MFR 1.5 sometimes marks a variable as small caps, which KaTeX cannot display.
export function normalizeFormula(latex: string): string {
    return latex.replace(/\\textsc\s*\{\s*([a-zA-Z])\s*\}/g, '\\mathrm{$1}');
}

const LOOP_REPEATS = 6;
const LOOP_LONGEST = 40;

/**
 * When the end of the sequence is one block repeated many times, the model is stuck. Returns the length to
 * keep (one copy of the block), or null when there is no loop.
 */
export function loopStart(ids: number[]): number | null {
    for (let size = 1; size <= LOOP_LONGEST; size++) {
        const span = size * LOOP_REPEATS;
        if (ids.length < span) break;
        const from = ids.length - span;
        let repeats = true;
        for (let i = from + size; i < ids.length && repeats; i++) repeats = ids[i] === ids[i - size];
        if (repeats) return from + size;
    }
    return null;
}
