import { describe, expect, it } from 'vitest';
import { outputCounts, slowFrames, smoothFrames, smoothTail } from './schedule';

describe('slowFrames', () => {
    it('puts the source frame first and spaces the frames by the source gap', () => {
        const frames = slowFrames(1, 1.04, 4, 0.5);
        expect(frames.map((f) => f.t)).toEqual([0, 0.25, 0.5, 0.75]);
        // 0.5 s into the range at 4x slower is 2 s into the result.
        expect(frames[0].time).toBeCloseTo(2);
        expect(frames[1].time - frames[0].time).toBeCloseTo(0.04);
        expect(frames[0].duration).toBeCloseTo(0.04);
    });

    it('lands the next source frame exactly where the last made frame ends', () => {
        const [first] = slowFrames(0, 0.04, 2, 0);
        const [next] = slowFrames(0.04, 0.08, 2, 0);
        expect(next.time - first.time).toBeCloseTo(0.08);
    });
});

describe('smoothFrames', () => {
    const run = (fps: number, target: number, count: number) => {
        const out: { t: number; time: number }[] = [];
        let next = 0;
        for (let i = 0; i < count; i++) {
            const step = smoothFrames(i / fps, (i + 1) / fps, 0, target, next);
            out.push(...step.frames);
            next = step.next;
        }
        return out;
    };

    it('doubles 30 to 60 with one frame halfway', () => {
        const frames = run(30, 60, 3);
        expect(frames.map((f) => Math.round(f.t * 100) / 100)).toEqual([0, 0.5, 0, 0.5, 0, 0.5]);
        expect(frames.map((f) => f.time)).toEqual([0, 1 / 60, 2 / 60, 3 / 60, 4 / 60, 5 / 60]);
    });

    it('spreads 24 to 60 over uneven positions without gaps or repeats', () => {
        const frames = run(24, 60, 3);
        expect(frames.map((f) => Math.round(f.t * 100) / 100)).toEqual([0, 0.4, 0.8, 0.2, 0.6, 0, 0.4, 0.8]);
        expect(frames.map((f) => f.time)).toEqual(Array.from({ length: 8 }, (_, i) => i / 60));
    });

    it('treats a frame within a hair of a source frame as that frame', () => {
        const { frames } = smoothFrames(0, 1 / 30, 0, 60, 0);
        expect(frames[0].t).toBe(0);
    });

    it('finishes with copies of the last frame up to its time', () => {
        // The last source frame is at 3/30 s: grid frames 6 is exactly there.
        expect(smoothTail(0.1, 0, 60, 6).map((f) => f.time)).toEqual([6 / 60]);
        expect(smoothTail(0.1, 0, 60, 7)).toEqual([]);
    });
});

describe('outputCounts', () => {
    it('counts what slowing makes and what it must draw', () => {
        expect(outputCounts(31, 1, { kind: 'slow', factor: 4 })).toEqual({ frames: 124, seconds: 4, made: 90 });
    });

    it('keeps the length when smoothing', () => {
        expect(outputCounts(30, 1, { kind: 'smooth', fps: 60 })).toEqual({ frames: 60, seconds: 1, made: 30 });
    });
});
