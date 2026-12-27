import { describe, expect, it } from 'vitest';
import { brushTouch, findFlaws, fixAt, keepLines, type Guide } from './smart-fix';

const SIZE = 120;
const PAPER = 255;
const SKIN = 215;
const INK = 20;
const at = (x: number, y: number) => y * SIZE + x;

/** A square drawn with a two pixel line from 30 to 90, filled with grey, on white paper. */
const shade = (x: number, y: number) => {
    const inset = Math.min(x - 30, 90 - x, y - 30, 90 - y);
    if (inset < 0) return PAPER;
    return inset < 2 ? INK : SKIN;
};

function drawing(opacity: (x: number, y: number) => number): Guide {
    const photo = new Uint8ClampedArray(SIZE * SIZE * 4);
    const alpha = new Uint8Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
            photo.fill(shade(x, y), at(x, y) * 4, at(x, y) * 4 + 3);
            alpha[at(x, y)] = opacity(x, y);
        }
    return { width: SIZE, height: SIZE, photo, alpha };
}

const whole = drawing((x, y) => (shade(x, y) === PAPER ? 0 : 255));
const click = { range: 30, everywhere: false };

describe('findFlaws', () => {
    it('finds nothing in a clean cut-out', () => {
        expect(findFlaws(whole)).toMatchObject({ missingCount: 0, leftoverCount: 0 });
    });

    it('finds the inside a model dropped and a scrap of background it kept', () => {
        const flaws = findFlaws(
            drawing((x, y) => (shade(x, y) === INK || (x > 4 && x < 11 && y > 4 && y < 11) ? 255 : 0)),
        );
        expect(flaws).toMatchObject({ missingCount: 1, leftoverCount: 1 });
        expect(flaws.missing[at(60, 60)]).toBe(255);
        expect(flaws.missing[at(20, 60)]).toBe(0);
        expect(flaws.leftover[at(8, 8)]).toBe(255);
        expect(flaws.leftover[at(60, 60)]).toBe(0);
    });

    it('leaves an opening alone when it shows the background', () => {
        const ring = drawing((x, y) => (shade(x, y) === PAPER ? 0 : 255));
        for (let y = 50; y < 70; y++)
            for (let x = 50; x < 70; x++) {
                ring.photo.fill(PAPER, at(x, y) * 4, at(x, y) * 4 + 3);
                ring.alpha[at(x, y)] = 0;
            }
        const flaws = findFlaws(ring);
        expect(flaws.missingCount).toBe(0);
        expect(flaws.hollow[at(60, 60)]).toBe(255);
    });
});

it('does not report a part that was cleared on purpose', () => {
    const first = findFlaws(whole);
    const cleared = drawing((x, y) => (shade(x, y) === INK ? 255 : 0));
    expect(findFlaws(cleared, first).missingCount).toBe(0);
    expect(findFlaws(cleared).missingCount).toBe(1);
});

describe('fixAt', () => {
    it('takes the clicked colour away and keeps the line around it', () => {
        const fix = fixAt(whole, findFlaws(whole), 60, 60, click);
        expect(fix?.mode).toBe('erase');
        expect(fix?.mask[at(40, 80)]).toBe(255);
        expect(fix?.mask[at(30, 60)]).toBe(0);
        expect(fix?.mask[at(10, 60)]).toBe(0);
    });

    it('brings a missing part back without the background around it', () => {
        const hollow = drawing((x, y) => (shade(x, y) === INK ? 255 : 0));
        const fix = fixAt(hollow, findFlaws(hollow), 60, 60, click);
        expect(fix?.mode).toBe('restore');
        expect(fix?.mask[at(40, 80)]).toBe(255);
        expect(fix?.mask[at(10, 60)]).toBe(0);
    });

    it('brings the backdrop back only when asked to', () => {
        expect(fixAt(whole, findFlaws(whole), 10, 10, click)).toBeNull();
        expect(fixAt(whole, findFlaws(whole), 10, 10, { ...click, only: 'restore' })?.mode).toBe('restore');
    });
});

it('keeps a smart brush on its own side of a line', () => {
    const touched = brushTouch(whole, 36, 60, 20, 30);
    expect(touched).toContain(at(45, 60));
    expect(touched).not.toContain(at(25, 60));
});

it('keeps the lines and clears the colour between them', () => {
    const data = new Uint8ClampedArray(whole.photo);
    whole.alpha.forEach((value, i) => (data[i * 4 + 3] = value));
    keepLines({ data, width: SIZE, height: SIZE });
    expect(data[at(31, 60) * 4 + 3]).toBe(255);
    expect(data[at(60, 60) * 4 + 3]).toBe(0);
});
