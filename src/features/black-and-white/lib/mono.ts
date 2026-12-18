export type Filter = 'natural' | 'red' | 'orange' | 'yellow' | 'green' | 'blue';
export type Tone = 'neutral' | 'warm' | 'cool';

export interface MonoSettings {
    filter: Filter;
    /** -0.5 flattens, 0 leaves it, 0.5 adds half again. */
    contrast: number;
    tone: Tone;
}

type Weights = readonly [number, number, number];

/**
 * How much each colour adds to the grey, in linear light. Each set sums to 1, so white stays white.
 * The coloured ones copy what a lens filter of that colour did to black and white film.
 */
export const FILTERS: Record<Filter, { label: string; hint: string; weights: Weights }> = {
    natural: { label: 'Natural', hint: 'Brightness as the eye sees it', weights: [0.2126, 0.7152, 0.0722] },
    red: { label: 'Red filter', hint: 'Dark, dramatic skies and smooth skin', weights: [0.7, 0.3, 0] },
    orange: { label: 'Orange filter', hint: 'Deeper skies, lighter skin', weights: [0.5, 0.45, 0.05] },
    yellow: { label: 'Yellow filter', hint: 'A slightly darker sky, the classic look', weights: [0.35, 0.6, 0.05] },
    green: { label: 'Green filter', hint: 'Lighter leaves and grass', weights: [0.15, 0.8, 0.05] },
    blue: { label: 'Blue filter', hint: 'More haze and mist, darker skin', weights: [0.1, 0.25, 0.65] },
};

/** Shift of each channel at mid grey; it fades to nothing at black and white. */
const TONES: Record<Tone, Weights> = {
    neutral: [0, 0, 0],
    warm: [0.08, 0.01, -0.1],
    cool: [-0.04, 0, 0.06],
};

export const TONE_LABELS: Record<Tone, string> = { neutral: 'Neutral', warm: 'Warm sepia', cool: 'Cool' };

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const STEPS = 4096;
const ENCODE = Uint8Array.from({ length: STEPS + 1 }, (_, i) => {
    const y = i / STEPS;
    const c = y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055;
    return Math.round(c * 255);
});

/** For each grey level, the final red, green and blue, with contrast and tone baked in. */
function outputTables({ contrast, tone }: MonoSettings) {
    const shift = TONES[tone];
    const tables = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
    for (let level = 0; level < 256; level++) {
        const v = Math.min(1, Math.max(0, 0.5 + (level / 255 - 0.5) * (1 + contrast)));
        const mid = 4 * v * (1 - v);
        for (let c = 0; c < 3; c++) tables[c][level] = Math.round((v + shift[c] * mid) * 255);
    }
    return tables;
}

/** Turns RGBA pixels black and white in place. Alpha is kept. */
export function monochrome(pixels: Uint8ClampedArray, settings: MonoSettings) {
    const [wr, wg, wb] = FILTERS[settings.filter].weights;
    const [red, green, blue] = outputTables(settings);
    for (let i = 0; i < pixels.length; i += 4) {
        const y = wr * LINEAR[pixels[i]] + wg * LINEAR[pixels[i + 1]] + wb * LINEAR[pixels[i + 2]];
        const level = ENCODE[Math.round(Math.min(1, y) * STEPS)];
        pixels[i] = red[level];
        pixels[i + 1] = green[level];
        pixels[i + 2] = blue[level];
    }
}
