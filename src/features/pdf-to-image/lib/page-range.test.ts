import { describe, expect, it } from 'vitest';
import { parsePageRange } from './page-range';

describe('parsePageRange', () => {
    it('selects every page when empty and sorts and dedupes otherwise', () => {
        expect(parsePageRange('  ', 3)).toEqual([1, 2, 3]);
        expect(parsePageRange('5, 1-2, 2', 5)).toEqual([1, 2, 5]);
    });

    it.each(['0', '2-1', '1-9', 'x', '1-', ' , '])('rejects %j', (input) => {
        expect(() => parsePageRange(input, 5)).toThrow();
    });
});
