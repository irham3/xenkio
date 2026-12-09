import { describe, expect, it } from 'vitest';
import { apply, multiply, toPixels, viewSize, viewTransform } from './geometry';
import { buildLines, locate, wordsUnder } from './text-index';
import { matchTerm } from './patterns';

// A CropBox that does not start at 0,0, as in many scanned and cropped files.
const crop = [50, 100, 250, 400]; // 200 wide, 300 tall

const corners = (rotate: number) => {
    const m = viewTransform(crop, rotate);
    return {
        bottomLeft: apply(m, 50, 100),
        topLeft: apply(m, 50, 400),
        topRight: apply(m, 250, 400),
    };
};

describe('PDF space to view space', () => {
    it('flips y and moves the CropBox to the origin', () => {
        expect(corners(0)).toEqual({ bottomLeft: [0, 300], topLeft: [0, 0], topRight: [200, 0] });
        expect(viewSize(crop, 0)).toEqual({ width: 200, height: 300 });
    });

    it('turns the page clockwise for /Rotate 90, 180 and 270', () => {
        expect(corners(90)).toEqual({ bottomLeft: [0, 0], topLeft: [300, 0], topRight: [300, 200] });
        expect(viewSize(crop, 90)).toEqual({ width: 300, height: 200 });
        expect(corners(180)).toEqual({ bottomLeft: [200, 0], topLeft: [200, 300], topRight: [0, 300] });
        expect(corners(270)).toEqual({ bottomLeft: [300, 200], topLeft: [0, 200], topRight: [0, 0] });
    });

    it('scales to pixels for a chosen resolution', () => {
        const [x, y] = apply(viewTransform(crop, 90, 300 / 72), 250, 400);
        expect(x).toBeCloseTo(1250);
        expect(y).toBeCloseTo(833.333);
    });
});

describe('box to pixels', () => {
    it('rounds outward with a bleed and stays inside the image', () => {
        const image = { width: 1000, height: 1000 };
        expect(toPixels({ x: 10.2, y: 20.7, width: 30.1, height: 5 }, 2, image)).toEqual({
            x: 19,
            y: 40,
            width: 63,
            height: 13,
        });
        expect(toPixels({ x: -5, y: 490, width: 20, height: 20 }, 2, image)).toEqual({
            x: 0,
            y: 979,
            width: 31,
            height: 21,
        });
    });
});

describe('text positions on turned and cropped pages', () => {
    // 10 pt text at user-space (60, 300): one item "Hello world", 55 pt advance.
    const item = { str: 'Hello world', transform: [10, 0, 0, 10, 60, 300], width: 55 };

    it('covers the matched word on an upright page', () => {
        const [line] = buildLines([item], viewTransform(crop, 0));
        const [hit] = locate(line, matchTerm(line.text, 'world'));
        // "world" is characters 6 to 11 of 11, so x from 30 to 55 after the 10 pt CropBox shift.
        expect(hit.text).toBe('world');
        expect(hit.rect.x).toBeCloseTo(10 + 30 - 1);
        expect(hit.rect.width).toBeCloseTo(25 + 2);
        // Baseline at view y 100, glyphs from 10 pt above to 3 pt below.
        expect(hit.rect.y).toBeCloseTo(90 - 1);
        expect(hit.rect.height).toBeCloseTo(13 + 2);
    });

    it('turns the box with the page for /Rotate 90', () => {
        const [line] = buildLines([item], viewTransform(crop, 90));
        const [hit] = locate(line, matchTerm(line.text, 'world'));
        // The baseline now runs down the page, at view x = 300 - 100 = 200.
        expect(hit.rect.y).toBeCloseTo(10 + 30 - 1);
        expect(hit.rect.height).toBeCloseTo(25 + 2);
        expect(hit.rect.x).toBeCloseTo(200 - 3 - 1);
        expect(hit.rect.width).toBeCloseTo(13 + 2);
    });

    it('joins items split mid-phrase and finds the words a drawn box hides', () => {
        const view = viewTransform(crop, 0);
        const parts = [
            { str: 'Budi', transform: [10, 0, 0, 10, 60, 300], width: 20 },
            { str: 'Santoso', transform: [10, 0, 0, 10, 82.5, 300], width: 35 },
        ];
        const [line] = buildLines(parts, view);
        expect(line.text).toBe('Budi Santoso');
        expect(locate(line, matchTerm(line.text, 'budi santoso'))).toHaveLength(1);
        const box = { x: 30, y: 88, width: 40, height: 16 };
        expect(wordsUnder([line], box)).toEqual(['Santoso']);
    });

    it('agrees with multiply for a scaled item matrix', () => {
        const m = multiply(viewTransform(crop, 0), item.transform);
        expect(apply(m, 0, 0)).toEqual([10, 100]);
    });
});
