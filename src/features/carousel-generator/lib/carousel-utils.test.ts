import { describe, expect, it } from 'vitest';
import type { CarouselConfig, CarouselImage } from '../types';
import { MAX_SLIDES, recalculateLayout } from './carousel-utils';

const image = (id: string, width: number, height: number, order: number): CarouselImage => ({
    id,
    file: {} as File,
    url: '',
    width,
    height,
    x: 0,
    y: 0,
    scale: 1,
    baseScale: 1,
    rotation: 0,
    order,
});
const config = (layout: CarouselConfig['layout'], images: CarouselImage[]): CarouselConfig => ({
    size: '1080x1080',
    layout,
    backgroundColor: '#fff',
    images,
    slideCount: 1,
    gap: 40,
});

describe('recalculateLayout', () => {
    it('centres each grid image on its own slide inside the gap', () => {
        const out = recalculateLayout(config('grid', [image('b', 500, 1000, 1), image('a', 2000, 1000, 0)]));
        expect(out.slideCount).toBe(2);
        const [first, second] = out.images;
        expect(first.id).toBe('a');
        expect(first.baseScale).toBeCloseTo(1000 / 2000);
        expect(first.x).toBeCloseTo(40);
        expect(second.x).toBeGreaterThanOrEqual(1080);
    });

    it('spreads a panorama over the slides its ratio needs, capped', () => {
        expect(recalculateLayout(config('split', [image('p', 3240, 1080, 0)])).slideCount).toBe(3);
        expect(recalculateLayout(config('split', [image('p', 1080 * 100, 1080, 0)])).slideCount).toBe(MAX_SLIDES);
        expect(recalculateLayout(config('split', [])).slideCount).toBe(2);
    });

    it('leaves freeform layouts alone', () => {
        const cfg = config('freeform', [image('a', 10, 10, 0)]);
        expect(recalculateLayout(cfg)).toBe(cfg);
    });
});
