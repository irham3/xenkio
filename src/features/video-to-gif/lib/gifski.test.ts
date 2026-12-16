import { describe, expect, it } from 'vitest';
import { parsePam } from './gifski';

const frame = (fill: number) => [
    ...new TextEncoder().encode('P7\nWIDTH 2\nHEIGHT 1\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n'),
    ...new Array<number>(8).fill(fill),
];

describe('parsePam', () => {
    it('joins the pixels of every frame', () => {
        const frames = parsePam(new Uint8Array([...frame(1), ...frame(2)]));
        expect(frames).toMatchObject({ count: 2, width: 2, height: 1 });
        expect([...frames.pixels]).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2]);
    });

    it('rejects a cut-off file', () => {
        expect(() => parsePam(new Uint8Array(frame(1).slice(0, -1)))).toThrow();
    });
});
