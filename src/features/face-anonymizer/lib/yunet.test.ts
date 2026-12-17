import { describe, expect, it } from 'vitest';
import { nms, planTiles, rgbaToYunetTensor, YUNET_INPUT_SIZE } from './yunet';
import { sampleSize } from './sample-size';
import { DEFAULT_BLUR_INTENSITY } from '../constants';

describe('face detection helpers', () => {
    it('scans a small image once and a large one in overlapping tiles inside the image', () => {
        expect(planTiles(500, 400)).toHaveLength(1);
        const tiles = planTiles(4000, 3000);
        expect(tiles.length).toBeGreaterThan(10);
        expect(tiles.every((t) => t.x >= 0 && t.y >= 0)).toBe(true);
    });

    it('scans a medium group photo at native size and caps a huge one', () => {
        // A 822 × 1023 photo shrunk to 640 lost a small face; native-size tiles found it.
        expect(
            planTiles(822, 1023)
                .slice(1)
                .every((t) => t.size === YUNET_INPUT_SIZE),
        ).toBe(true);
        expect(planTiles(8000, 6000).length).toBeLessThanOrEqual(65);
        expect(planTiles(3840, 2160, 16).length).toBeLessThanOrEqual(17);
    });

    it('keeps the best of overlapping boxes only', () => {
        const kept = nms(
            [
                { x: 0, y: 0, width: 100, height: 100, score: 0.7 },
                { x: 5, y: 5, width: 100, height: 100, score: 0.9 },
                { x: 400, y: 400, width: 50, height: 50, score: 0.6 },
            ],
            0.3,
        );
        expect(kept.map((b) => b.score)).toEqual([0.9, 0.6]);
    });

    it('lays pixels out as BGR planes', () => {
        const rgba = new Uint8Array(YUNET_INPUT_SIZE * YUNET_INPUT_SIZE * 4);
        rgba.set([10, 20, 30, 255]);
        const tensor = rgbaToYunetTensor(rgba);
        const plane = YUNET_INPUT_SIZE * YUNET_INPUT_SIZE;
        expect([tensor[0], tensor[plane], tensor[2 * plane]]).toEqual([30, 20, 10]);
    });

    it('hides a large face as much as a small one', () => {
        expect(sampleSize(2000, 2000, 'blur', DEFAULT_BLUR_INTENSITY)).toEqual(
            sampleSize(200, 200, 'blur', DEFAULT_BLUR_INTENSITY),
        );
        expect(sampleSize(300, 300, 'blur', 99).width).toBe(3);
    });
});
