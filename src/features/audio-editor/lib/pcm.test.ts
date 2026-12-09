import { describe, expect, it } from 'vitest';
import { append, cutOut, frameCount, removeSilence, trimTo, type Pcm } from './pcm';
import { pushState, startHistory, undo, currentState } from './history';

const RATE = 1000;
/** `pattern` of loud (1) and silent (0) seconds. */
const signal = (pattern: number[]): Pcm => {
    const channel = new Float32Array(pattern.length * RATE);
    pattern.forEach((loud, s) => {
        for (let i = 0; i < RATE; i++) channel[s * RATE + i] = loud ? 0.5 * Math.sin(i / 3) : 0;
    });
    return { sampleRate: RATE, channels: [channel] };
};

describe('pcm edits', () => {
    it('trims and cuts by region', () => {
        const pcm = signal([1, 0, 1, 0]);
        expect(frameCount(trimTo(pcm, { start: 1, end: 3 }))).toBe(2 * RATE);
        expect(frameCount(cutOut(pcm, { start: 1, end: 3 }))).toBe(2 * RATE);
    });

    it('removes long silences but keeps padding between sounds', () => {
        const pcm = signal([0, 1, 0, 0, 1, 0]);
        const out = removeSilence(pcm, { thresholdDb: -40, minSilence: 0.5, padding: 0.1 });
        // The outer seconds shrink to 0.1 s each, the two-second gap to 0.2 s
        expect(frameCount(out) / RATE).toBeCloseTo(2.4, 2);
    });

    it('joins mono after stereo as two channels', () => {
        const stereo: Pcm = { sampleRate: RATE, channels: [new Float32Array(10), new Float32Array(10)] };
        const joined = append(stereo, signal([1]));
        expect(joined.channels).toHaveLength(2);
        expect(frameCount(joined)).toBe(10 + RATE);
    });

    it('drops the oldest undo steps past the memory budget', () => {
        let history = startHistory(4);
        for (const size of [4, 4, 4]) history = pushState(history, size, (n) => n, 10);
        expect(history.states).toHaveLength(2);
        expect(currentState(undo(history))).toBe(4);
    });
});
