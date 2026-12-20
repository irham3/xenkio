/**
 * The CLIP tokenizer that Stable Diffusion 1.5's text encoder reads: byte-level BPE over lower-cased words, with
 * the start and end tokens and padding to 77. Built from the model's own vocab.json and merges.txt.
 */

export const CONTEXT_LENGTH = 77;
const START = '<|startoftext|>';
const END = '<|endoftext|>';
/** The merges the original tokenizer reads: the file's first line is a version header. */
const MERGE_COUNT = 49152 - 256 - 2;
const WORDS = /<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|\p{L}+|\p{N}|[^\s\p{L}\p{N}]+/giu;

/** GPT-2's map from bytes to printable characters, so every byte has a character in the vocabulary. */
function byteCharacters(): string[] {
    const printable = (from: string, to: string) =>
        Array.from({ length: to.charCodeAt(0) - from.charCodeAt(0) + 1 }, (_, i) => from.charCodeAt(0) + i);
    const kept = new Set([...printable('!', '~'), ...printable('¡', '¬'), ...printable('®', 'ÿ')]);
    const map: string[] = [];
    let extra = 0;
    for (let byte = 0; byte < 256; byte++) {
        map[byte] = String.fromCharCode(kept.has(byte) ? byte : 256 + extra++);
    }
    return map;
}

export function createClipTokenizer(vocab: Record<string, number>, merges: string) {
    const ranks = new Map<string, number>();
    merges
        .split('\n')
        .slice(1, MERGE_COUNT + 1)
        .forEach((line, rank) => ranks.set(line.trim(), rank));
    const bytes = byteCharacters();
    const encoder = new TextEncoder();
    const cache = new Map<string, string[]>();
    const start = vocab[START];
    const end = vocab[END];

    /** Merges the word's pieces, best-ranked pair first, until no known pair is left. */
    const bpe = (word: string): string[] => {
        const cached = cache.get(word);
        if (cached) return cached;
        const parts = [...word];
        parts[parts.length - 1] += '</w>';
        for (;;) {
            let best = -1;
            let bestRank = Infinity;
            for (let i = 0; i < parts.length - 1; i++) {
                const rank = ranks.get(`${parts[i]} ${parts[i + 1]}`);
                if (rank !== undefined && rank < bestRank) {
                    bestRank = rank;
                    best = i;
                }
            }
            if (best < 0) break;
            const first = parts[best];
            const second = parts[best + 1];
            for (let i = 0; i < parts.length - 1; i++) {
                if (parts[i] === first && parts[i + 1] === second) parts.splice(i, 2, first + second);
            }
        }
        cache.set(word, parts);
        return parts;
    };

    /** The 77 token ids for `text`; anything past 75 tokens is dropped, as the original tokenizer does. */
    return (text: string): Int32Array<ArrayBuffer> => {
        const clean = text.replace(/\s+/g, ' ').trim().toLowerCase();
        const ids: number[] = [];
        for (const [word] of clean.matchAll(WORDS)) {
            const mapped = Array.from(encoder.encode(word), (byte) => bytes[byte]).join('');
            for (const piece of bpe(mapped)) {
                const id = vocab[piece];
                if (id !== undefined) ids.push(id);
            }
        }
        const tokens = new Int32Array(CONTEXT_LENGTH).fill(end);
        tokens[0] = start;
        tokens.set(ids.slice(0, CONTEXT_LENGTH - 2), 1);
        tokens[Math.min(ids.length, CONTEXT_LENGTH - 2) + 1] = end;
        return tokens;
    };
}
