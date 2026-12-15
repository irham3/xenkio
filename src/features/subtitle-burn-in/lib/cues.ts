import type { TranscriptChunk } from '@/features/speech-to-text/types';

/** One caption: shown from `start` to `end` seconds. `text` may hold line breaks the user typed. */
export type Cue = TranscriptChunk;

/** A caption longer than this is split, so it fits on two lines of a subtitle. */
const MAX_CUE_CHARS = 84;
/** Words-at-a-time captions show at most this many words, and break earlier when they get long. */
const MAX_GROUP_WORDS = 3;
const MAX_GROUP_CHARS = 18;
/** Shortest time a caption stays up when the transcript gave it no real length. */
const MIN_SECONDS = 0.8;
const SECONDS_PER_CHAR = 0.06;

const words = (text: string) => text.split(/\s+/).filter(Boolean);

/** Groups `list` greedily: a group closes when adding the next word would break one of the limits. */
function group(list: string[], maxChars: number, maxWords = Infinity): string[] {
    const groups: string[] = [];
    let current: string[] = [];
    for (const word of list) {
        const next = [...current, word].join(' ');
        if (current.length > 0 && (next.length > maxChars || current.length >= maxWords)) {
            groups.push(current.join(' '));
            current = [word];
        } else {
            current.push(word);
        }
    }
    if (current.length > 0) groups.push(current.join(' '));
    return groups;
}

/** Shares the time from `start` to `end` between `parts` by their length, so longer parts stay up longer. */
function spread(parts: string[], start: number, end: number): Cue[] {
    const weights = parts.map((part) => part.length + 1);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let at = start;
    return parts.map((text, i) => {
        const length = ((end - start) * weights[i]) / total;
        const cue = { start: at, end: at + length, text };
        at += length;
        return cue;
    });
}

const readingTime = (text: string) => Math.max(MIN_SECONDS, text.length * SECONDS_PER_CHAR);

/** Keeps every cue at least long enough to notice, and stops each one when the next begins. */
function settle(cues: Cue[]): Cue[] {
    return cues.map((cue, i) => {
        const next = cues[i + 1];
        const wanted = Math.max(cue.end, cue.start + readingTime(cue.text));
        return { ...cue, end: next ? Math.max(cue.start + 0.1, Math.min(wanted, next.start)) : wanted };
    });
}

/** Turns transcript chunks into captions short enough to read, sharing a long chunk's time between its parts. */
export function cuesFromChunks(chunks: TranscriptChunk[]): Cue[] {
    const sorted = chunks.filter((chunk) => chunk.text.trim()).sort((a, b) => a.start - b.start);
    const cues = sorted.flatMap((chunk, i) => {
        // Whisper sometimes gives a chunk no length; it then gets reading time, up to where the next one starts
        const end =
            chunk.end - chunk.start >= MIN_SECONDS / 2
                ? chunk.end
                : Math.min(chunk.start + readingTime(chunk.text), sorted[i + 1]?.start ?? Infinity);
        return spread(group(words(chunk.text), MAX_CUE_CHARS), chunk.start, Math.max(end, chunk.start));
    });
    return settle(cues);
}

/** Splits each caption into groups of one to three words for short-video captions, timed by length. */
export function wordGroups(cues: Cue[]): Cue[] {
    return cues.flatMap((cue) => spread(group(words(cue.text), MAX_GROUP_CHARS, MAX_GROUP_WORDS), cue.start, cue.end));
}

/** The caption on screen at `time`, if any. */
export const cueAt = (cues: Cue[], time: number): Cue | undefined =>
    cues.find((cue) => time >= cue.start && time < cue.end);

const TIME = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

function seconds(value: string): number | null {
    const match = TIME.exec(value);
    if (!match) return null;
    const [, hours = '0', minutes, secs, fraction] = match;
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(secs) + Number(fraction.padEnd(3, '0')) / 1000;
}

/** Reads SubRip (.srt) or WebVTT (.vtt) text. Styling tags are dropped; line breaks are kept. */
export function parseSubtitles(source: string): Cue[] {
    const cues: Cue[] = [];
    for (const block of source.replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
        const lines = block.split('\n');
        const timing = lines.findIndex((line) => line.includes('-->'));
        if (timing < 0) continue;
        const [from, to] = lines[timing].split('-->');
        const start = seconds(from);
        const end = seconds(to);
        const text = lines
            .slice(timing + 1)
            .join('\n')
            .replace(/<[^>]*>|\{\\[^}]*\}/g, '')
            .trim();
        if (start !== null && end !== null && end > start && text) cues.push({ start, end, text });
    }
    return cues.sort((a, b) => a.start - b.start);
}
