const HALF_WIDTH = 12;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));

/**
 * Converts a signal to another sample rate with a Hann-windowed sinc filter. The filter for each position
 * between two input samples is worked out once, so a long track costs only multiplications.
 */
export function resample(
    input: Float32Array,
    from: number,
    to: number,
    length = Math.round((input.length * to) / from),
): Float32Array<ArrayBuffer> {
    if (from === to) {
        const copy = new Float32Array(length);
        copy.set(input.subarray(0, length));
        return copy;
    }

    const divisor = gcd(from, to);
    const phases = to / divisor;
    const step = from / divisor;
    // Going down, the filter must also cut what the lower rate cannot hold.
    const cutoff = Math.min(1, to / from);
    const reach = Math.ceil(HALF_WIDTH / cutoff);
    const kernels = new Map<number, Float32Array>();

    const kernel = (phase: number) => {
        let weights = kernels.get(phase);
        if (!weights) {
            weights = new Float32Array(2 * reach + 1);
            const fraction = phase / phases;
            let sum = 0;
            for (let k = -reach; k <= reach; k++) {
                const x = k - fraction;
                const window = 0.5 + 0.5 * Math.cos((Math.PI * x) / (reach + 1));
                const weight = cutoff * sinc(x * cutoff) * window;
                weights[k + reach] = weight;
                sum += weight;
            }
            for (let k = 0; k < weights.length; k++) weights[k] /= sum;
            kernels.set(phase, weights);
        }
        return weights;
    };

    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) {
        const position = i * step;
        const base = Math.floor(position / phases);
        const weights = kernel(position - base * phases);
        const first = Math.max(0, base - reach);
        const last = Math.min(input.length - 1, base + reach);
        let sum = 0;
        for (let j = first; j <= last; j++) sum += input[j] * weights[j - base + reach];
        out[i] = sum;
    }
    return out;
}
