import { describe, expect, it } from 'vitest';
import { BLANK_CHECK_WIDTH, inkCoverage, isBlank } from './blank';

const WIDTH = BLANK_CHECK_WIDTH;
const HEIGHT = Math.round(WIDTH * (792 / 612));

/** A page-sized RGBA buffer filled with one grey level, with `inked` pixels drawn black. */
function page(paper: number, inked: number, alpha = 255): Uint8ClampedArray {
    const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
        const value = i < inked ? 0 : paper;
        data.set([value, value, value, alpha], i * 4);
    }
    return data;
}

describe('blank page detection', () => {
    it('treats white, transparent and grey scanned paper as blank', () => {
        expect(isBlank(inkCoverage(page(255, 0)))).toBe(true);
        expect(isBlank(inkCoverage(page(0, 0, 0)))).toBe(true);
        expect(isBlank(inkCoverage(page(205, 0)))).toBe(true);
    });

    it('tolerates a few specks but not a single line of text', () => {
        // A page number or scanner dust: about 0.05% of the pixels.
        expect(isBlank(inkCoverage(page(240, Math.round(WIDTH * HEIGHT * 0.0005))))).toBe(true);
        // One short line of small text at this size covers roughly 0.2%.
        expect(isBlank(inkCoverage(page(255, Math.round(WIDTH * HEIGHT * 0.002))))).toBe(false);
    });

    it('measures the inked share against the paper tone', () => {
        expect(inkCoverage(page(255, (WIDTH * HEIGHT) / 4))).toBeCloseTo(0.25, 2);
        expect(inkCoverage(new Uint8ClampedArray())).toBe(0);
    });
});
