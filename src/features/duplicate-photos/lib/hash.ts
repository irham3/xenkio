/** Perceptual hashes: short fingerprints that stay close when a photo is resized, recompressed or trimmed. */

/** A square grey copy of a photo. */
export interface Grey {
    data: ArrayLike<number>;
    size: number;
}

export interface Print {
    /** 64 bits of pHash and 64 of dHash, as four 32-bit words. */
    words: Uint32Array;
}

export interface Fingerprint {
    full: Print;
    /** The same hashes of the middle of the photo, which is what matches a cropped copy. */
    centre: Print;
    /** Average red, green and blue. */
    colour: [number, number, number];
}

const CENTRE = 0.85;

/** Averages a square part of the picture down to width x height cells. */
function shrink({ data, size }: Grey, width: number, height: number, part: number): number[] {
    const from = (size * (1 - part)) / 2;
    const span = size * part;
    const out: number[] = [];
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            const [x0, x1] = [Math.floor(from + (x * span) / width), Math.ceil(from + ((x + 1) * span) / width)];
            const [y0, y1] = [Math.floor(from + (y * span) / height), Math.ceil(from + ((y + 1) * span) / height)];
            let sum = 0;
            for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) sum += data[v * size + u];
            out.push(sum / ((x1 - x0) * (y1 - y0)));
        }
    return out;
}

const DCT = 32;
const COSINES = Array.from({ length: 8 }, (_, k) =>
    Array.from({ length: DCT }, (_, n) => Math.cos(((2 * n + 1) * k * Math.PI) / (2 * DCT))),
);

/** The 8 x 8 lowest frequencies of the picture, each compared with their median. */
function pHash(grey: Grey, part: number): boolean[] {
    const pixels = shrink(grey, DCT, DCT, part);
    const rows = Array.from({ length: DCT }, (_, y) =>
        COSINES.map((wave) => wave.reduce((sum, c, x) => sum + c * pixels[y * DCT + x], 0)),
    );
    const low = COSINES.flatMap((wave) => COSINES.map((_, u) => wave.reduce((sum, c, y) => sum + c * rows[y][u], 0)));
    const median = [...low].sort((a, b) => a - b)[32];
    return low.map((value) => value > median);
}

/** Whether each of 8 x 8 cells is brighter than its right neighbour. */
function dHash(grey: Grey, part: number): boolean[] {
    const pixels = shrink(grey, 9, 8, part);
    return Array.from({ length: 64 }, (_, i) => {
        const at = Math.floor(i / 8) * 9 + (i % 8);
        return pixels[at] > pixels[at + 1];
    });
}

function print(grey: Grey, part: number): Print {
    const words = new Uint32Array(4);
    [...pHash(grey, part), ...dHash(grey, part)].forEach((bit, i) => {
        if (bit) words[i >>> 5] |= 1 << (i & 31);
    });
    return { words };
}

export function fingerprint(grey: Grey, colour: [number, number, number]): Fingerprint {
    return { full: print(grey, 1), centre: print(grey, CENTRE), colour };
}

function ones(value: number): number {
    let v = value - ((value >>> 1) & 0x55555555);
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

const distance = (a: Print, b: Print) =>
    ones(a.words[0] ^ b.words[0]) +
    ones(a.words[1] ^ b.words[1]) +
    ones(a.words[2] ^ b.words[2]) +
    ones(a.words[3] ^ b.words[3]);

/** How alike two photos are, from 0 to 100. Unrelated photos land around 50. */
export function similarity(a: Fingerprint, b: Fingerprint): number {
    // Hashes ignore colour, so differently coloured pictures with the same shapes are told apart here
    if (a.colour.some((value, i) => Math.abs(value - b.colour[i]) > 40)) return 0;
    const bits = Math.min(distance(a.full, b.full), distance(a.centre, b.full), distance(a.full, b.centre));
    return 100 - (bits / 128) * 100;
}
