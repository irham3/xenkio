import { describe, expect, it } from 'vitest';
import { findPageBreaks } from './paginate';

describe('findPageBreaks', () => {
    it('needs no break when the content fits', () => {
        expect(findPageBreaks(100, 100, 100, [])).toEqual([]);
    });

    it('cuts at the page edge when nothing is in the way', () => {
        expect(findPageBreaks(250, 100, 100, [])).toEqual([100, 200]);
    });

    it('moves the cut above a line that would be split', () => {
        expect(findPageBreaks(150, 100, 100, [{ top: 90, bottom: 110 }])).toEqual([90]);
    });

    it('cuts a box taller than a page at the edge instead of looping', () => {
        expect(findPageBreaks(300, 100, 100, [{ top: 0, bottom: 250 }])).toEqual([100, 200]);
    });

    it('stops when there is no room for content', () => {
        expect(findPageBreaks(300, 0, 100, [])).toEqual([]);
    });
});
