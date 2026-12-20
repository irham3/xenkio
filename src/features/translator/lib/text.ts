import type { Cue } from '@/features/subtitle-burn-in/lib/cues';

/** Text cut into the sentences to translate and what stands between them. */
export interface Plan {
    /** Each entry is a sentence's index, or a string kept as it is. */
    parts: (number | string)[];
    sentences: string[];
}

const LONGEST = 400;

/** A sentence over the model's length is cut at commas and spaces rather than losing its end. */
function short(sentence: string): string[] {
    const pieces: string[] = [];
    let rest = sentence;
    while (rest.length > LONGEST) {
        const comma = rest.lastIndexOf(', ', LONGEST);
        const space = rest.lastIndexOf(' ', LONGEST);
        const cut = comma > LONGEST / 2 ? comma + 1 : space > 0 ? space : LONGEST;
        pieces.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
    }
    return rest ? [...pieces, rest] : pieces;
}

/** The models were trained a sentence at a time. Line breaks are kept where they are. */
export function planText(text: string, language: string): Plan {
    const segmenter = new Intl.Segmenter(language, { granularity: 'sentence' });
    const plan: Plan = { parts: [], sentences: [] };
    text.replace(/\r\n?/g, '\n')
        .split('\n')
        .forEach((line, index) => {
            if (index > 0) plan.parts.push('\n');
            // Keep addresses out of the model, even when a URL exceeds its input length.
            const pieces = line.split(
                /((?:https?:\/\/|www\.)[^\s<>"]+|[\p{L}\p{N}._%+'-]{1,64}@[\p{L}\p{N}.-]+\.[\p{L}]{2,})/iu,
            );
            for (const [position, piece] of pieces.entries()) {
                if (position % 2 || !/[\p{L}\p{N}]/u.test(piece)) {
                    plan.parts.push(piece);
                    continue;
                }
                const prefix = piece.match(/^\s+/)?.[0];
                if (prefix) plan.parts.push(prefix);
                let first = true;
                for (const { segment } of segmenter.segment(piece.trim())) {
                    for (const sentence of short(segment.trim())) {
                        if (!first) plan.parts.push(' ');
                        first = false;
                        plan.parts.push(plan.sentences.push(sentence) - 1);
                    }
                }
                const suffix = piece.match(/\s+$/)?.[0];
                if (suffix) plan.parts.push(suffix);
            }
        });
    return plan;
}

export const fillPlan = (plan: Plan, translated: string[]): string =>
    plan.parts.map((part) => (typeof part === 'string' ? part : translated[part])).join('');

/** What to translate for each caption: its lines joined, as a sentence often runs over both. */
export const cueTexts = (cues: Cue[]): string[] => cues.map((cue) => cue.text.replace(/\s*\n\s*/g, ' '));

const ONE_LINE = 42;

/** A long caption goes back on two lines, broken at the space nearest its middle. */
export function twoLines(text: string): string {
    if (text.length <= ONE_LINE) return text;
    const spaces = [...text.matchAll(/ /g)].map((match) => match.index);
    if (spaces.length === 0) return text;
    const middle = spaces.reduce((best, at) =>
        Math.abs(at - text.length / 2) < Math.abs(best - text.length / 2) ? at : best,
    );
    return `${text.slice(0, middle)}\n${text.slice(middle + 1)}`;
}

/** The same captions, at the same times, in the new words. */
export const translatedCues = (cues: Cue[], translated: string[]): Cue[] =>
    cues.map((cue, index) => ({ ...cue, text: twoLines(translated[index]) }));
