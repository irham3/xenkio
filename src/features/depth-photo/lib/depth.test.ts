import { describe, expect, it } from 'vitest';
import { paint } from './colormap';
import { camera } from './motion';

describe('depth photo', () => {
    it('loops without a jump and never zooms out past the frame', () => {
        for (const path of ['circle', 'sideways', 'push'] as const) {
            const [first, last] = [camera(path, 0, 1), camera(path, 1, 1)];
            expect(last.x).toBeCloseTo(first.x);
            expect(last.zoom).toBeCloseTo(first.zoom);
            expect(first.zoom).toBeGreaterThan(1);
        }
    });

    it('paints far dark and near light in both palettes', () => {
        expect([...paint(new Uint8Array([0, 255]), 'grey')]).toEqual([0, 0, 0, 255, 255, 255, 255, 255]);
        expect([...paint(new Uint8Array([0, 255]), 'colour')]).toEqual([0, 0, 4, 255, 252, 255, 164, 255]);
    });
});
