import { describe, expect, it } from 'vitest';
import { cutAudio, findSilences, keptFrames, videoFilter } from './cuts';

const RATE = 1000;
const settings = { thresholdDb: -35, minSilence: 0.5, margin: 0.1 };

/** Loud and quiet stretches, given as [seconds, amplitude]. */
function sound(...parts: [number, number][]) {
    return new Float32Array(parts.flatMap(([seconds, level]) => Array(Math.round(seconds * RATE)).fill(level)));
}

describe('jump cut', () => {
    it('cuts long pauses and leaves a margin beside speech', () => {
        const samples = sound([1, 0.5], [1, 0], [1, 0.5], [0.3, 0], [1, 0.5], [1, 0]);

        const cuts = findSilences([samples], RATE, settings);

        expect(cuts).toHaveLength(2);
        expect(cuts[0].start).toBeCloseTo(1.1);
        expect(cuts[0].end).toBeCloseTo(1.9);
        // Nothing follows the last pause, so it keeps no margin at the end.
        expect(cuts[1].end).toBeCloseTo(5.3);
    });

    it('keeps sound and picture the same length, fading only at the joins', () => {
        const kept = keptFrames([{ start: 1.01, end: 1.99 }], 3, 25);
        const [out] = cutAudio([sound([3, 0.5])], RATE, kept, 25);

        expect(kept).toEqual([
            { start: 0, end: 26 },
            { start: 49, end: 75 },
        ]);
        expect(out).toHaveLength((52 / 25) * RATE);
        expect(out[0]).toBe(0.5);
        expect(out[1039]).toBe(0);
        expect(out[1040]).toBe(0);
        expect(videoFilter(kept, 25)).toContain("select='between(n,0,25)+between(n,49,74)'");
    });
});
