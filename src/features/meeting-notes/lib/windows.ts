import type { Segment } from '../types';

// The speech model hears 30 seconds at once; a longer window would be split and lose sentences.
const MAX_SECONDS = 28;
const MAX_GAP_SECONDS = 5;

export interface TimedText {
    /** Seconds from the start of the audio given to the model. */
    start: number;
    end: number;
    text: string;
}

export interface Window {
    start: number;
    end: number;
    segments: Segment[];
}

/**
 * Joins neighbouring sentences of a channel, because the model mishears short ones without the words
 * around them.
 */
export function groupWindows(segments: Segment[]): Window[] {
    const windows: Window[] = [];
    const open = new Map<Segment['channel'], Window>();
    for (const segment of segments) {
        const window = open.get(segment.channel);
        if (window && segment.end - window.start <= MAX_SECONDS && segment.start - window.end <= MAX_GAP_SECONDS) {
            window.end = segment.end;
            window.segments.push(segment);
        } else {
            const next = { start: segment.start, end: segment.end, segments: [segment] };
            open.set(segment.channel, next);
            windows.push(next);
        }
    }
    return windows;
}

// The last chunk of a transcript can come without an end, so it is guessed from its length.
const LETTERS_PER_SECOND = 15;
const endOf = ({ start, end, text }: TimedText) => (end > start ? end : start + text.length / LETTERS_PER_SECOND);

/**
 * The sentences the model left out: it can stop partway through a window, and they have to be
 * transcribed one by one.
 */
export function unheard({ start, segments }: Window, chunks: TimedText[]): Segment[] {
    return segments.filter((segment) => {
        const duration = segment.end - segment.start;
        const heard = chunks.reduce((sum, chunk) => {
            const from = Math.max(segment.start, start + chunk.start);
            return sum + Math.max(0, Math.min(segment.end, start + endOf(chunk)) - from);
        }, 0);
        return heard < duration / 2 && duration - heard >= 2;
    });
}

/** Gives each sentence of a window's transcript to the segment that was being spoken at that moment. */
export function spreadText({ start, end, segments }: Window, chunks: TimedText[]): string[] {
    const texts = segments.map((): string[] => []);
    for (const chunk of chunks) {
        const sentences = chunk.text.match(/[^.!?]+[.!?]*(?=\s|$)|\S+/g) ?? [];
        const length = sentences.reduce((sum, sentence) => sum + sentence.length, 0);
        const duration = Math.min(endOf(chunk), end - start) - chunk.start;
        let read = 0;
        for (const sentence of sentences) {
            // The model times whole chunks only, so a sentence is placed by its share of the letters.
            const middle = start + chunk.start + (duration * (read + sentence.length / 2)) / length;
            read += sentence.length;
            const distance = (s: Segment) => Math.max(s.start - middle, middle - s.end, 0);
            let nearest = 0;
            segments.forEach((s, i) => {
                if (distance(s) < distance(segments[nearest])) nearest = i;
            });
            texts[nearest].push(sentence.trim());
        }
    }
    return texts.map((parts) => parts.join(' '));
}
