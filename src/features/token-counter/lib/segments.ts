/** A stretch of the input and how many tokens it takes. */
export interface Segment {
    text: string;
    tokens: number;
}

/**
 * Turns token ids back into the text each one covers. A character can be split over several tokens, so
 * those are grouped until they decode to whole characters.
 */
export function toSegments(ids: number[], decode: (ids: number[]) => string, limit: number): Segment[] {
    const segments: Segment[] = [];
    let start = 0;
    const end = Math.min(ids.length, limit);
    for (let i = 0; i < end; i++) {
        const text = decode(ids.slice(start, i + 1));
        // U+FFFD marks an unfinished character; no character needs more than four tokens.
        if (text.endsWith('\uFFFD') && i - start < 3 && i < ids.length - 1) continue;
        segments.push({ text, tokens: i + 1 - start });
        start = i + 1;
    }
    return segments;
}
