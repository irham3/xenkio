import { srgbToLinear } from '@/features/color-picker/lib/color-utils';

type Matrix = readonly number[];

const LUMA = [0.2126, 0.7152, 0.0722] as const;

/** Blend between normal vision (0) and luminance-only vision (1). */
function achromaMatrix(severity: number): Matrix {
    return [0, 1, 2].flatMap((row) => LUMA.map((weight, col) => severity * weight + (row === col ? 1 - severity : 0)));
}

/**
 * 3x3 matrices for LINEAR RGB. Dichromacy and anomalous trichromacy use
 * Machado, Oliveira and Fernandes (2009), severity 1.0 and 0.6.
 */
export const MATRICES = {
    protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
    tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
    protanomaly: [0.38545, 0.769005, -0.154455, 0.100526, 0.829802, 0.069673, -0.007442, -0.02219, 1.029632],
    deuteranomaly: [0.498864, 0.674741, -0.173604, 0.205199, 0.754872, 0.039929, -0.011131, 0.030969, 0.980162],
    tritanomaly: [1.104996, -0.046633, -0.058363, -0.032137, 0.971635, 0.060503, 0.001336, 0.317922, 0.680742],
    achromatopsia: achromaMatrix(1),
    achromatomaly: achromaMatrix(0.6),
} satisfies Record<string, Matrix>;

export type ColorBlindnessType = keyof typeof MATRICES;

const DECODE = Float64Array.from({ length: 256 }, (_, i) => srgbToLinear(i));

// 16 bits of linear input keeps the dark end exact.
const ENCODE_MAX = 65535;
const ENCODE = Uint8ClampedArray.from({ length: ENCODE_MAX + 1 }, (_, i) => {
    const v = i / ENCODE_MAX;
    return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
});

const encode = (v: number) => ENCODE[v <= 0 ? 0 : v >= 1 ? ENCODE_MAX : Math.round(v * ENCODE_MAX)];

/** Rewrites RGBA pixel data in place; alpha is untouched. */
export function simulatePixels(data: Uint8ClampedArray, type: ColorBlindnessType): void {
    const m = MATRICES[type];
    for (let i = 0; i < data.length; i += 4) {
        const r = DECODE[data[i]];
        const g = DECODE[data[i + 1]];
        const b = DECODE[data[i + 2]];
        data[i] = encode(r * m[0] + g * m[1] + b * m[2]);
        data[i + 1] = encode(r * m[3] + g * m[4] + b * m[5]);
        data[i + 2] = encode(r * m[6] + g * m[7] + b * m[8]);
    }
}
