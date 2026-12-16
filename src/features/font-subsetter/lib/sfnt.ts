/** Reading and writing the table structure of TrueType, OpenType and WOFF files. */

export interface Table {
    tag: string;
    checksum: number;
    data: Uint8Array;
}

export interface Font {
    /** 0x00010000 or 'true' for TrueType outlines, 'OTTO' for CFF. */
    flavor: number;
    tables: Table[];
}

const WOFF = 0x774f4646;
const WOFF2 = 0x774f4632;
const COLLECTION = 0x74746366;
const SFNT_FLAVORS = [0x00010000, 0x74727565, 0x4f54544f];

const view = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const tagAt = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
const padded = (length: number) => (length + 3) & ~3;

async function pipe(bytes: Uint8Array, through: CompressionStream | DecompressionStream) {
    const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(through);
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

function slice(bytes: Uint8Array, offset: number, length: number) {
    if (offset + length > bytes.length) throw new Error('This font file is cut short or damaged.');
    return bytes.subarray(offset, offset + length);
}

export async function readFont(bytes: Uint8Array): Promise<Font> {
    if (bytes.length < 44) throw new Error('This is not a font file.');
    const data = view(bytes);
    const signature = data.getUint32(0);
    if (signature === WOFF2) throw new Error('WOFF2 input is not supported. Use the TTF, OTF or WOFF file.');
    if (signature === COLLECTION) throw new Error('Font collections (.ttc) are not supported.');
    const woff = signature === WOFF;
    const flavor = woff ? data.getUint32(4) : signature;
    if (!SFNT_FLAVORS.includes(flavor)) throw new Error('This is not a TTF, OTF or WOFF font.');

    const count = data.getUint16(woff ? 12 : 4);
    const tables: Table[] = [];
    for (let i = 0; i < count; i++) {
        if (woff) {
            const at = 44 + i * 20;
            const [offset, packed, length, checksum] = [4, 8, 12, 16].map((n) => data.getUint32(at + n));
            const stored = slice(bytes, offset, packed);
            const table = packed < length ? await pipe(stored, new DecompressionStream('deflate')) : stored;
            tables.push({ tag: tagAt(bytes, at), checksum, data: table });
        } else {
            const at = 12 + i * 16;
            const [checksum, offset, length] = [4, 8, 12].map((n) => data.getUint32(at + n));
            tables.push({ tag: tagAt(bytes, at), checksum, data: slice(bytes, offset, length) });
        }
    }
    return { flavor, tables };
}

export const table = (font: Font, tag: string) => font.tables.find((entry) => entry.tag === tag)?.data;

const sfntLength = (font: Font) =>
    12 + font.tables.length * 16 + font.tables.reduce((total, t) => total + padded(t.data.length), 0);

export function writeSfnt(font: Font): Uint8Array {
    const out = new Uint8Array(sfntLength(font));
    const data = view(out);
    const count = font.tables.length;
    const entrySelector = Math.floor(Math.log2(count));
    data.setUint32(0, font.flavor);
    [count, 16 << entrySelector, entrySelector, count * 16 - (16 << entrySelector)].forEach((value, i) =>
        data.setUint16(4 + i * 2, value),
    );
    let offset = 12 + count * 16;
    font.tables.forEach((entry, i) => {
        const at = 12 + i * 16;
        out.set(
            [...entry.tag].map((c) => c.charCodeAt(0)),
            at,
        );
        [entry.checksum, offset, entry.data.length].forEach((value, n) => data.setUint32(at + 4 + n * 4, value));
        out.set(entry.data, offset);
        offset += padded(entry.data.length);
    });
    return out;
}

export async function writeWoff(font: Font): Promise<Uint8Array> {
    const entries = await Promise.all(
        font.tables.map(async (entry) => {
            const packed = await pipe(entry.data, new CompressionStream('deflate'));
            return { entry, stored: packed.length < entry.data.length ? packed : entry.data };
        }),
    );
    const start = 44 + entries.length * 20;
    const out = new Uint8Array(start + entries.reduce((total, e) => total + padded(e.stored.length), 0));
    const data = view(out);
    [WOFF, font.flavor, out.length].forEach((value, i) => data.setUint32(i * 4, value));
    data.setUint16(12, entries.length);
    data.setUint32(16, sfntLength(font));
    data.setUint16(20, 1);
    let offset = start;
    entries.forEach(({ entry, stored }, i) => {
        const at = 44 + i * 20;
        out.set(
            [...entry.tag].map((c) => c.charCodeAt(0)),
            at,
        );
        [offset, stored.length, entry.data.length, entry.checksum].forEach((value, n) =>
            data.setUint32(at + 4 + n * 4, value),
        );
        out.set(stored, offset);
        offset += padded(stored.length);
    });
    return out;
}
