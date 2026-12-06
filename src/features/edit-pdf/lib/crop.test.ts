import { describe, expect, it } from 'vitest';
import { cropFromDrag, rotateCrop } from './crop';

describe('crop', () => {
    it('clamps a drag to the page and ignores a tiny one', () => {
        expect(cropFromDrag({ x: 300, y: -10 }, { x: 50, y: 80 }, { width: 200, height: 400 })).toEqual({
            x: 50,
            y: 0,
            width: 150,
            height: 80,
        });
        expect(cropFromDrag({ x: 5, y: 5 }, { x: 10, y: 10 }, { width: 200, height: 400 })).toBeNull();
    });

    it('moves with the page when it is turned', () => {
        expect(rotateCrop({ x: 10, y: 20, width: 30, height: 40 }, 100)).toEqual({
            x: 40,
            y: 10,
            width: 40,
            height: 30,
        });
    });
});
