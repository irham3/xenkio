export interface ImpulseShape {
    /** Seconds for the tail to fall by 60 dB. */
    decay: number;
    /** 0..1: how large the space is. 0.5 matches the recitation script this was tuned on. */
    size: number;
}

/**
 * Frequency bands of the tail and how fast each fades, as a share of `decay`. Treble dies first, the way air and
 * soft surfaces absorb it, which keeps a long reverb from hissing. Below 200 Hz nothing rings, so it does not boom.
 */
const BANDS = [
    { low: 200, high: 1200, scale: 1 },
    { low: 1200, high: 3500, scale: 0.75 },
    { low: 3500, high: 7500, scale: 0.45 },
] as const;

/** Small seeded random source, so the same settings always give the same reverb in preview and export. */
function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Runs a 2nd-order Butterworth high or low pass (RBJ cookbook) over `samples` in place. */
function filterInPlace(samples: Float32Array, type: 'highpass' | 'lowpass', cutoff: number, sampleRate: number) {
    const w = (2 * Math.PI * Math.min(cutoff, sampleRate * 0.45)) / sampleRate;
    const alpha = Math.sin(w) / Math.SQRT2;
    const cos = Math.cos(w);
    const a0 = 1 + alpha;
    const b1 = (type === 'lowpass' ? 1 - cos : -(1 + cos)) / a0;
    const b0 = b1 / (type === 'lowpass' ? 2 : -2);
    const b2 = b0;
    const a1 = (-2 * cos) / a0;
    const a2 = (1 - alpha) / a0;
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < samples.length; i++) {
        const x = samples[i];
        const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        samples[i] = y;
    }
}

/**
 * Builds a stereo impulse response of a space: a few early reflections, then a dense tail of band-limited noise
 * whose treble fades faster than its middle. Each channel gets its own noise, which makes the reverb wide while the
 * voice stays in the centre. Scaled to unit energy, so `wetDb` alone sets how loud the reverb is.
 */
export function generateImpulse(shape: ImpulseShape, sampleRate: number, seed = 1): Float32Array<ArrayBuffer>[] {
    const length = Math.max(1, Math.ceil(shape.decay * sampleRate));
    const size = Math.min(1, Math.max(0, shape.size));
    const buildUp = 0.01 + size * 0.04;
    const lastReflection = 0.005 + size * 0.08;
    const reflections = Math.round(4 + size * 8);

    return [0, 1].map((channel) => {
        const random = seededRandom(seed * 2 + channel + 1);
        const noise = new Float32Array(length);
        for (let i = 0; i < length; i++) noise[i] = random() * 2 - 1;

        const out = new Float32Array(length);
        for (const band of BANDS) {
            const part = noise.slice();
            filterInPlace(part, 'highpass', band.low, sampleRate);
            filterInPlace(part, 'lowpass', band.high, sampleRate);
            // Falls 60 dB (a factor of 1000) over decay × scale seconds
            const fall = Math.pow(1000, -1 / (shape.decay * band.scale * sampleRate));
            let envelope = 1;
            for (let i = 0; i < length; i++) {
                out[i] += part[i] * envelope;
                envelope *= fall;
            }
        }
        // The tail swells in instead of starting with a clap
        const swell = Math.min(length, Math.ceil(buildUp * sampleRate));
        for (let i = 0; i < swell; i++) out[i] *= i / swell;

        for (let tap = 0; tap < reflections; tap++) {
            const when = 0.005 + random() * (lastReflection - 0.005);
            const polarity = random() < 0.5 ? -1 : 1;
            out[Math.min(length - 1, Math.floor(when * sampleRate))] += polarity * 1.7 * Math.exp(-when * 40);
        }

        let energy = 0;
        for (let i = 0; i < length; i++) energy += out[i] * out[i];
        const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0;
        for (let i = 0; i < length; i++) out[i] *= scale;
        return out;
    });
}
