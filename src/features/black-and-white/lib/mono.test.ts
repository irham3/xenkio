import { describe, expect, it } from 'vitest';
import { monochrome, type MonoSettings } from './mono';

const plain: MonoSettings = { filter: 'natural', contrast: 0, tone: 'neutral' };
const grey = (rgba: number[], settings: MonoSettings = plain) => {
    const pixels = new Uint8ClampedArray(rgba);
    monochrome(pixels, settings);
    return [...pixels];
};

describe('monochrome', () => {
    it('keeps white, black and alpha, and gives equal channels', () => {
        expect(grey([255, 255, 255, 255, 0, 0, 0, 40])).toEqual([255, 255, 255, 255, 0, 0, 0, 40]);
        const [r, g, b] = grey([200, 80, 30, 255]);
        expect(r).toBe(g);
        expect(g).toBe(b);
    });

    it('lightens red through a red filter and darkens it through a blue one', () => {
        const natural = grey([220, 30, 30, 255])[0];
        expect(grey([220, 30, 30, 255], { ...plain, filter: 'red' })[0]).toBeGreaterThan(natural + 40);
        expect(grey([220, 30, 30, 255], { ...plain, filter: 'blue' })[0]).toBeLessThan(natural);
    });

    it('warms mid grey with the sepia tone', () => {
        const [r, , b] = grey([128, 128, 128, 255], { ...plain, tone: 'warm' });
        expect(r - b).toBeGreaterThan(30);
    });
});
