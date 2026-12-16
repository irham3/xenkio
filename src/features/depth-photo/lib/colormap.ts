export type Palette = 'grey' | 'colour';

/** Stops of the inferno map, from far (dark) to near (light). */
const STOPS = [
    [0, 0, 4],
    [66, 10, 104],
    [147, 38, 103],
    [221, 81, 58],
    [252, 165, 10],
    [252, 255, 164],
];

export function paint(depth: Uint8Array, palette: Palette): Uint8ClampedArray<ArrayBuffer> {
    const out = new Uint8ClampedArray(depth.length * 4);
    depth.forEach((value, i) => {
        if (palette === 'grey') out.set([value, value, value, 255], i * 4);
        else {
            const at = (value / 255) * (STOPS.length - 1);
            const from = Math.min(Math.floor(at), STOPS.length - 2);
            const mix = at - from;
            for (let c = 0; c < 3; c++) out[i * 4 + c] = STOPS[from][c] * (1 - mix) + STOPS[from + 1][c] * mix;
            out[i * 4 + 3] = 255;
        }
    });
    return out;
}
