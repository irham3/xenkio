interface Segment {
    segment: string;
    isWordLike?: boolean;
}

function createSegmenter(granularity: 'grapheme' | 'word', fallback: RegExp): (text: string) => Iterable<Segment> {
    if (typeof Intl.Segmenter === 'function') {
        const segmenter = new Intl.Segmenter(undefined, { granularity });
        return (text) => segmenter.segment(text);
    }
    // Firefox before 125 has no Intl.Segmenter. The patterns keep combining marks with their
    // letter, but cannot split emoji sequences or unspaced scripts as precisely.
    return (text) =>
        Array.from(text.matchAll(fallback), ([segment]) => ({
            segment,
            isWordLike: /[\p{L}\p{N}]/u.test(segment),
        }));
}

export const segmentGraphemes = createSegmenter('grapheme', /\r\n|\P{M}\p{M}*|\p{M}+/gu);
export const segmentWords = createSegmenter('word', /[\p{L}\p{N}\p{M}'’]+|[^\p{L}\p{N}\p{M}'’]+/gu);
