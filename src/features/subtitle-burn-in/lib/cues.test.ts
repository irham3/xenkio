import { describe, expect, it } from 'vitest';
import { cuesFromChunks, parseSubtitles, wordGroups } from './cues';

describe('cuesFromChunks', () => {
    it('splits a long chunk into readable cues that share its time and do not overlap', () => {
        const text = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' ');
        const cues = cuesFromChunks([
            { start: 0, end: 10, text },
            { start: 10, end: 11, text: 'next' },
        ]);
        expect(cues.length).toBeGreaterThan(2);
        expect(cues.every((cue) => cue.text.length <= 84)).toBe(true);
        expect(cues[0].start).toBe(0);
        cues.slice(1).forEach((cue, i) => expect(cue.start).toBeGreaterThanOrEqual(cues[i].end - 1e-9));
    });

    it('gives a zero-length chunk enough time to read', () => {
        const [cue] = cuesFromChunks([{ start: 5, end: 5, text: 'Halo semua' }]);
        expect(cue.end - cue.start).toBeGreaterThanOrEqual(0.8 - 1e-9);
    });
});

describe('wordGroups', () => {
    it('shows at most three words at a time within the cue time', () => {
        const groups = wordGroups([{ start: 2, end: 4, text: 'satu dua tiga empat lima' }]);
        expect(groups.map((g) => g.text)).toEqual(['satu dua tiga', 'empat lima']);
        expect(groups[0].start).toBe(2);
        expect(groups[1].end).toBeCloseTo(4);
    });
});

describe('parseSubtitles', () => {
    it('reads SRT and VTT timings, drops tags and keeps line breaks', () => {
        const srt =
            '1\r\n00:00:01,500 --> 00:00:03,000\r\n<i>Hello</i>\r\nthere\r\n\r\n2\r\n00:00:04,000 --> 00:00:05,250\r\nBye\r\n';
        const vtt = 'WEBVTT\n\n00:01.000 --> 00:02.500 align:start\nHai\n';
        expect(parseSubtitles(srt)).toEqual([
            { start: 1.5, end: 3, text: 'Hello\nthere' },
            { start: 4, end: 5.25, text: 'Bye' },
        ]);
        expect(parseSubtitles(vtt)).toEqual([{ start: 1, end: 2.5, text: 'Hai' }]);
    });
});
