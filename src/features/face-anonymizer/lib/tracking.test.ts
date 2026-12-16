import { describe, expect, it } from 'vitest';
import { padRegion, trackFaces } from './tracking';

const face = (x: number) => ({ x, y: 10, width: 100, height: 100 });

describe('face tracking', () => {
    it('keeps a face covered through missed frames and just before and after it is seen', () => {
        const covered = trackFaces([[], [], [face(0)], [], [], [face(30)], [], []], { maxGap: 3, hold: 1 });
        expect(covered.map((boxes) => boxes.length)).toEqual([0, 1, 1, 1, 1, 1, 1, 0]);
        expect(covered[3][0].x).toBeCloseTo(10);
        // Moving 10 px a frame, so it is expected that far behind and ahead.
        expect(covered[1][0].x).toBeCloseTo(-10);
        expect(covered[6][0].x).toBeCloseTo(40);
    });

    it('does not slide a box from one face to another far away', () => {
        const covered = trackFaces([[face(0)], [face(600)]], { maxGap: 3, hold: 0 });
        expect(covered).toEqual([[face(0)], [face(600)]]);
    });

    it('pads inside the frame', () => {
        expect(padRegion(face(0), 0.5, 120, 500)).toEqual({ x: 0, y: 0, width: 120, height: 160 });
    });
});
