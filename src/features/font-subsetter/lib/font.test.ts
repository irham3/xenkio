import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { codepoints, embedding, fontNames } from './info';
import { parseRanges, wanted } from './ranges';
import { readFont, writeSfnt, writeWoff } from './sfnt';

const require = createRequire(import.meta.url);
// A classic worker script: it puts subsetFont on the global object
require('../worker/font-core.js');
const { subsetFont } = globalThis as unknown as {
    subsetFont: (hb: WebAssembly.Exports, font: Uint8Array, codes: number[]) => Uint8Array;
};

const source = new Uint8Array(readFileSync('public/fonts/captions/captions.ttf'));

async function harfbuzz() {
    const wasm = readFileSync('node_modules/harfbuzzjs/dist/harfbuzz-subset.wasm');
    const { instance } = await WebAssembly.instantiate(wasm);
    (instance.exports._initialize as () => void)();
    return instance.exports;
}

describe('font subsetter', () => {
    it('keeps the asked characters and every name record', async () => {
        const original = await readFont(source);
        const subset = await readFont(subsetFont(await harfbuzz(), source, wanted('custom', 'Ab', '') ?? []));
        expect(codepoints(subset)).toEqual([0x41, 0x62]);
        expect(fontNames(subset)).toEqual(fontNames(original));
        expect(fontNames(subset).copyright).toBeTruthy();
    });

    it('writes WOFF that reads back table for table', async () => {
        const original = await readFont(source);
        const woff = await writeWoff(original);
        expect(woff.length).toBeLessThan(source.length);
        expect(writeSfnt(await readFont(woff))).toEqual(writeSfnt(original));
    });

    it('warns when the font forbids modification or subsetting', () => {
        const os2 = new Uint8Array(10);
        new DataView(os2.buffer).setUint16(8, 0x102);
        const font = { flavor: 0x10000, tables: [{ tag: 'OS/2', checksum: 0, data: os2 }] };
        expect(embedding(font).warnings).toHaveLength(2);
    });

    it('reads Unicode ranges and refuses nonsense', () => {
        expect(parseRanges('U+41-43, e9')).toEqual([0x41, 0x42, 0x43, 0xe9]);
        expect(() => parseRanges('U+5A-41')).toThrow(/not a Unicode range/);
    });
});
