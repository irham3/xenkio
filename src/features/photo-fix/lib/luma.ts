/**
 * The published deblurring weights go wild on strongly saturated colour (a pure red, a green screen): the
 * picture comes back as noise. Blur is carried by brightness, so the model only sees the picture's brightness,
 * as grey RGB, and the change it makes is added back to every channel of the original.
 */

/** Runs the network on one planar RGB tile (0..1) and returns its planar RGB output. */
export type RunTile = (input: Float32Array) => Promise<Float32Array>;

/** Brightness (Rec. 709 weights) of a planar RGB tile, as a grey planar RGB tile. */
export function toGrey(input: Float32Array): Float32Array {
    const n = input.length / 3;
    const grey = new Float32Array(input.length);
    for (let i = 0; i < n; i++) {
        const y = 0.2126 * input[i] + 0.7152 * input[n + i] + 0.0722 * input[2 * n + i];
        grey[i] = grey[n + i] = grey[2 * n + i] = y;
    }
    return grey;
}

/** The original tile with the brightness change the model made, per pixel, added to every channel. */
export function addBrightnessChange(input: Float32Array, grey: Float32Array, output: Float32Array): Float32Array {
    const n = input.length / 3;
    const result = new Float32Array(input.length);
    for (let i = 0; i < n; i++) {
        const delta = (output[i] + output[n + i] + output[2 * n + i]) / 3 - grey[i];
        result[i] = input[i] + delta;
        result[n + i] = input[n + i] + delta;
        result[2 * n + i] = input[2 * n + i] + delta;
    }
    return result;
}

export class UnstablePrediction extends Error {}

// Even greyscale text and hard edges can make this model diverge. Check raw values
// before conversion to bytes turns an invalid prediction into black and white noise.
function plausible(source: Float32Array, prediction: Float32Array) {
    if (prediction.length !== source.length) return false;
    let change = 0;
    for (let i = 0; i < prediction.length; i++) {
        const delta = Math.abs(prediction[i] - source[i]);
        if (!Number.isFinite(delta) || delta > 1) return false;
        change += delta;
    }
    return change <= 0.15 * source.length;
}

/** Wraps a network so it only works on brightness. */
export const onBrightness =
    (run: RunTile): RunTile =>
    async (input) => {
        const grey = toGrey(input);
        const output = await run(grey);
        if (plausible(grey, output)) return addBrightnessChange(input, grey, output);

        // Text and flat colours can destabilize different tiles at different contrasts.
        // Only apply the residual so the original brightness and colours stay intact.
        for (const contrast of [0.12, 0.06]) {
            const reduced = grey.map((value) => 0.45 + (value - 0.45) * contrast);
            const retry = await run(reduced);
            // Cap the gain on the last attempt to avoid magnifying small errors.
            const restored = retry.map((value, i) => grey[i] + (value - reduced[i]) / 0.12);
            if (plausible(grey, restored)) return addBrightnessChange(input, grey, restored);
        }
        throw new UnstablePrediction('Blur could not restore this image reliably. Try another photo or turn off Blur.');
    };
