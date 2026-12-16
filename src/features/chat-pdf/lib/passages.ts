export interface Passage {
    page: number;
    text: string;
}

export interface Match extends Passage {
    score: number;
}

// The search models read about 128 to 256 tokens; more than this and the end of a passage is ignored.
const WORDS = 90;
const OVERLAP = 20;
export const TOP = 3;

/** Cuts each page into overlapping runs of words. A passage never crosses pages, so its number is certain. */
export function passagesFrom(pages: string[]): Passage[] {
    return pages.flatMap((text, index) => {
        const words = text.split(/\s+/).filter(Boolean);
        const passages: Passage[] = [];
        for (let at = 0; at < words.length; at += WORDS - OVERLAP) {
            passages.push({ page: index + 1, text: words.slice(at, at + WORDS).join(' ') });
            if (at + WORDS >= words.length) break;
        }
        return passages;
    });
}

/** A PDF of pictures has next to no text in it. */
export const isScanned = (pages: string[]) => pages.join('').replace(/\s/g, '').length < 20 * pages.length;

/** The passages most like the question, or none when nothing is like enough. Vectors have length one. */
export function search(
    passages: Passage[],
    vectors: Float32Array[],
    question: Float32Array,
    threshold: number,
): Match[] {
    return passages
        .map((passage, i) => ({
            ...passage,
            score: vectors[i].reduce((sum, value, at) => sum + value * question[at], 0),
        }))
        .filter((match) => match.score >= threshold)
        .sort((a, b) => b.score - a.score)
        .slice(0, TOP);
}

export function answerPrompt(question: string, matches: Match[]): string {
    const quoted = matches.map((match) => `[page ${match.page}] ${match.text}`).join('\n\n');
    return `Excerpts from a document:

${quoted}

Question: ${question}

Answer the question in one short sentence, in the language of the question, using only the excerpts.`;
}
