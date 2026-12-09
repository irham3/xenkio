import { describe, expect, it } from 'vitest';
import {
    anchorCentre,
    normaliseRotation,
    pageView,
    tileCentres,
    toUserSpace,
    userToView,
    viewToUser,
} from './geometry';

const media = { x: 0, y: 0, width: 600, height: 800 };
const crop = { x: 50, y: 100, width: 400, height: 500 };

describe('page geometry', () => {
    it('reads odd /Rotate values as quarter turns', () => {
        expect([0, 90, -90, 450, 540, -180].map(normaliseRotation)).toEqual([0, 90, 270, 90, 180, 180]);
    });

    it('maps the visible top-left corner to the right user-space corner for each rotation', () => {
        const corners = [0, 90, 180, 270].map((rotate) => viewToUser(pageView(media, crop, rotate), { x: 0, y: 0 }));
        // Unrotated: top-left of the CropBox. 90: bottom-left. 180: bottom-right. 270: top-right.
        expect(corners).toEqual([
            { x: 50, y: 600 },
            { x: 50, y: 100 },
            { x: 450, y: 100 },
            { x: 450, y: 600 },
        ]);
    });

    it('swaps width and height on sideways pages and clips the CropBox to the MediaBox', () => {
        expect(pageView(media, crop, 90)).toMatchObject({ width: 500, height: 400 });
        expect(pageView(media, { x: -20, y: 700, width: 200, height: 300 }, 0).crop).toEqual({
            x: 0,
            y: 700,
            width: 180,
            height: 100,
        });
    });

    it('round-trips points through user space', () => {
        for (const rotate of [0, 90, 180, 270]) {
            const view = pageView(media, crop, rotate);
            const point = { x: 37, y: 211 };
            expect(userToView(view, viewToUser(view, point))).toEqual(point);
        }
    });

    it('draws upright text on a page shown turned a quarter', () => {
        const view = pageView(media, crop, 90);
        const centre = anchorCentre(view, 'bottom-right', 20, { width: 40, height: 10 });
        expect(centre).toEqual({ x: 460, y: 375 });
        const start = toUserSpace(view, { centre, width: 40, height: 10, rotation: 0 });
        // Bottom-left of the box in view space is (440, 380); pdf-lib rotates the text 90 degrees.
        expect(start).toEqual({ x: 430, y: 540, rotate: 90 });
    });

    it('tiles the whole page with centres that reach into it', () => {
        const centres = tileCentres({ width: 600, height: 800 }, { width: 100, height: 100 }, 50);
        expect(centres.length).toBeGreaterThan(20);
        expect(centres.every(({ x, y }) => x > -50 && x < 650 && y > -50 && y < 850)).toBe(true);
        expect(tileCentres({ width: 5000, height: 5000 }, { width: 1, height: 1 }, 0).length).toBeLessThanOrEqual(400);
    });
});
