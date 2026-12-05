import { segmentGraphemes, segmentWords } from './segment';

export interface TextStats {
    words: number;
    characters: number;
    charactersNoSpaces: number;
    sentences: number;
    paragraphs: number;
    lines: number;
    readingTime: string;
    speakingTime: string;
}

export interface WordFrequency {
    word: string;
    count: number;
    density: number;
}

const READING_WPM = 200;
const SPEAKING_WPM = 130;
// Scripts written without spaces between words need dictionary segmentation.
const UNSPACED_SCRIPT =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;
const LETTER = /\p{L}/u;

export function countWords(text: string): number {
    let count = 0;
    for (const token of text.split(/[\s–—]+/)) {
        if (UNSPACED_SCRIPT.test(token)) {
            for (const segment of segmentWords(token)) {
                if (segment.isWordLike) count++;
            }
        } else if (LETTER_OR_NUMBER.test(token)) {
            count++;
        }
    }
    return count;
}

/** Counts what a reader sees as one character, so an emoji or accented letter is 1. */
export function countCharacters(text: string): number {
    // Fast path: without CR, printable ASCII, tabs and newlines are one character each.
    if (!/[^\t\n -~]/.test(text)) return text.length;
    const segments = segmentGraphemes(text)[Symbol.iterator]();
    let count = 0;
    while (!segments.next().done) count++;
    return count;
}

function countSentences(text: string): number {
    // The following space is checked in the callback: as a lookahead it would backtrack
    // quadratically over long runs of dots.
    return text
        .replace(/[.!?…]+["'”’)\]]*/g, (end: string, at: number) =>
            /\S/.test(text.charAt(at + end.length)) ? end : '\n\n',
        )
        .split(/[。！？]+|\n[^\S\n]*\n/)
        .filter((part) => LETTER_OR_NUMBER.test(part)).length;
}

function formatTime(minutes: number): string {
    const total = Math.ceil(minutes * 60);
    if (total < 60) return `${total} sec`;
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return secs === 0 ? `${mins} min` : `${mins} min ${secs} sec`;
}

export function computeStats(text: string): TextStats {
    const hasText = text.trim() !== '';
    const words = countWords(text);

    return {
        words,
        characters: countCharacters(text),
        charactersNoSpaces: countCharacters(text.replace(/\s/g, '')),
        sentences: countSentences(text),
        paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length,
        lines: hasText ? text.split(/\r\n|\r|\n/).length : 0,
        readingTime: formatTime(words / READING_WPM),
        speakingTime: formatTime(words / SPEAKING_WPM),
    };
}

export function computeTopWords(text: string, limit: number): WordFrequency[] {
    const frequency = new Map<string, number>();
    let total = 0;
    for (const { segment, isWordLike } of segmentWords(text)) {
        if (!isWordLike || !LETTER.test(segment)) continue;
        const word = segment.toLowerCase().replace(/’/g, "'");
        frequency.set(word, (frequency.get(word) ?? 0) + 1);
        total++;
    }

    return Array.from(frequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([word, count]) => ({ word, count, density: (count / total) * 100 }));
}
