import { expect, it } from 'vitest';
import { boundsOf, clearHole, contextAround } from './hole';

it('finds the bounds of a mask and the context around them, inside the photo', () => {
    const mask = new Uint8Array(10 * 8);
    mask[2 * 10 + 3] = 255;
    mask[4 * 10 + 6] = 1;
    const hole = boundsOf(mask, 10, 8);
    expect(hole).toEqual({ x: 3, y: 2, right: 7, bottom: 5 });
    expect(boundsOf(new Uint8Array(4), 2, 2)).toBeNull();
    expect(contextAround({ x: 100, y: 10, right: 140, bottom: 30 }, 400, 300)).toEqual({
        x: 60,
        y: 0,
        right: 180,
        bottom: 70,
    });
});

it('paints the hole with the average of the known pixels', () => {
    const pixels = new Uint8ClampedArray([10, 20, 30, 255, 30, 40, 50, 255, 200, 200, 200, 255]);
    clearHole(pixels, new Uint8Array([1, 1, 0]));
    expect([...pixels.slice(8)]).toEqual([20, 30, 40, 255]);
});
