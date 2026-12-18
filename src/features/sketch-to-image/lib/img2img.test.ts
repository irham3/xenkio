import { describe, expect, it } from 'vitest';
import { emptyPaper, img2imgTimesteps, stylePrompt } from './img2img';

describe('img2imgTimesteps', () => {
    it('runs the last share of the schedule, ending at the cleanest step', () => {
        const steps = img2imgTimesteps(20, 0.75);
        expect(steps).toHaveLength(15);
        expect(steps.at(-1)).toBe(1);
        expect(steps[0]).toBeLessThan(img2imgTimesteps(20, 1)[0]);
    });

    it('always runs at least one step', () => {
        expect(img2imgTimesteps(20, 0)).toEqual([1]);
    });
});

describe('stylePrompt', () => {
    it('puts the trimmed description in the style sentence', () => {
        expect(stylePrompt('a photo of {}, detailed', '  a red  fox ')).toBe('a photo of a red fox, detailed');
    });

    it('falls back to the scene when nothing is described', () => {
        expect(stylePrompt('a photo of {}', ' ')).toBe('a photo of the scene');
    });
});

describe('emptyPaper', () => {
    const pixels = (colours: number[][]) => Uint8ClampedArray.from(colours.flatMap((c) => [...c, 255]));

    it('calls a drawing that is mostly white paper a line drawing', () => {
        const result = emptyPaper(
            pixels([
                [255, 255, 255],
                [250, 245, 240],
                [255, 255, 255],
                [0, 0, 0],
            ]),
        );
        expect([...result.paper]).toEqual([1, 1, 1, 0]);
        expect(result.lines).toBe(true);
    });

    it('does not count a coloured-in drawing', () => {
        expect(
            emptyPaper(
                pixels([
                    [80, 160, 220],
                    [40, 120, 40],
                    [255, 255, 255],
                ]),
            ).lines,
        ).toBe(false);
    });
});
