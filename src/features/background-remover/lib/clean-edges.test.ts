import { describe, expect, it } from 'vitest';
import { cleanEdges } from './clean-edges';

const SIZE = 120;
const ORANGE = [235, 125, 0];
type Shade = (x: number, y: number) => { colour: number[]; alpha: number };

function clean(shade: Shade) {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4);
    for (let i = 0; i < SIZE * SIZE; i++) {
        const { colour, alpha } = shade(i % SIZE, Math.floor(i / SIZE));
        data.set([...colour, alpha * 255], i * 4);
    }
    cleanEdges({ data, width: SIZE, height: SIZE });
    return (x: number, y: number) => Array.from(data.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4));
}

/** A square subject from 20 to 100, with one half-transparent column of mixed colour at its left edge. */
const subject =
    (colour: number[], inside: Shade = () => ({ colour, alpha: 1 })): Shade =>
    (x, y) => {
        if (x < 20 || x >= 100 || y < 20 || y >= 100) return { colour: ORANGE, alpha: 0 };
        if (x === 20) return { colour: colour.map((value, c) => (value + ORANGE[c]) / 2), alpha: 0.5 };
        return inside(x, y);
    };

describe('cleanEdges', () => {
    it('takes the background colour out of a mixed edge', () => {
        const [r, , b] = clean(subject([30, 30, 30]))(20, 60);
        expect(r - b).toBeLessThan(25);
    });

    it('opens a small gap the model filled in', () => {
        const gap: Shade = (x, y) =>
            x > 24 && x < 31 && y > 55 && y < 65 ? { colour: ORANGE, alpha: 1 } : { colour: [30, 30, 30], alpha: 1 };
        const at = clean(subject([30, 30, 30], gap));
        expect(at(27, 60)[3]).toBeLessThan(20);
        expect(at(60, 60)).toEqual([30, 30, 30, 255]);
    });

    it('keeps a subject that has the background colour itself', () => {
        const at = clean(subject(ORANGE));
        expect(at(24, 60)).toEqual([...ORANGE, 255]);
        expect(at(60, 60)).toEqual([...ORANGE, 255]);
    });

    it('keeps skin in front of an orange wall', () => {
        const [r, g, b, a] = clean(subject([224, 172, 140]))(23, 60);
        expect(a).toBe(255);
        expect(Math.abs(r - 224) + Math.abs(g - 172) + Math.abs(b - 140)).toBeLessThan(12);
    });
});
