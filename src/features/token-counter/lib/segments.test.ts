import { describe, expect, it } from 'vitest';
import { toSegments } from './segments';

describe('toSegments', () => {
    it('groups the tokens of a split character and stops at the limit', () => {
        const bytes = [...new TextEncoder().encode('a€b')];
        const decode = (ids: number[]) => new TextDecoder().decode(new Uint8Array(ids));
        expect(toSegments(bytes, decode, 100)).toEqual([
            { text: 'a', tokens: 1 },
            { text: '€', tokens: 3 },
            { text: 'b', tokens: 1 },
        ]);
        expect(toSegments(bytes, decode, 1)).toEqual([{ text: 'a', tokens: 1 }]);
    });
});
