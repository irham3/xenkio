/** Frequency resolution of the measurements; plenty for matching broad levels. */
const FFT_SIZE = 4096;
/** Sound segments measured at most, spread over the whole file, so long files stay quick. */
const MAX_SEGMENTS = 256;

/** In-place radix-2 FFT of `re` + i·`im` (length a power of two). */
function fft(re: Float64Array, im: Float64Array) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            [re[i], re[j]] = [re[j], re[i]];
            [im[i], im[j]] = [im[j], im[i]];
        }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const angle = (-2 * Math.PI) / len;
        const wRe = Math.cos(angle);
        const wIm = Math.sin(angle);
        for (let start = 0; start < n; start += len) {
            let cRe = 1;
            let cIm = 0;
            for (let k = 0; k < len / 2; k++) {
                const a = start + k;
                const b = a + len / 2;
                const tRe = re[b] * cRe - im[b] * cIm;
                const tIm = re[b] * cIm + im[b] * cRe;
                re[b] = re[a] - tRe;
                im[b] = im[a] - tIm;
                re[a] += tRe;
                im[a] += tIm;
                const next = cRe * wRe - cIm * wIm;
                cIm = cRe * wIm + cIm * wRe;
                cRe = next;
            }
        }
    }
}

/** Power of one segment per frequency bin (0..FFT_SIZE/2), added to `into`. */
function addPower(samples: ArrayLike<number>, from: number, window: Float64Array | null, into: Float64Array) {
    const re = new Float64Array(FFT_SIZE);
    const im = new Float64Array(FFT_SIZE);
    const end = Math.min(samples.length, from + FFT_SIZE);
    for (let i = from; i < end; i++) re[i - from] = samples[i] * (window ? window[i - from] : 1);
    fft(re, im);
    for (let bin = 0; bin < into.length; bin++) into[bin] += re[bin] * re[bin] + im[bin] * im[bin];
}

/** Average power spectrum of a sound (Welch's method, Hann window), mixed to mono. Only its shape matters. */
export function soundSpectrum(channels: Float32Array[]): Float64Array {
    const power = new Float64Array(FFT_SIZE / 2 + 1);
    const length = channels[0]?.length ?? 0;
    const segments = Math.max(1, Math.floor(length / FFT_SIZE));
    const hop = Math.max(1, Math.floor(segments / MAX_SEGMENTS));
    const window = Float64Array.from(
        { length: FFT_SIZE },
        (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE),
    );
    const mono = new Float64Array(FFT_SIZE);
    for (let segment = 0; segment < segments; segment += hop) {
        const from = segment * FFT_SIZE;
        mono.fill(0);
        for (const channel of channels) {
            for (let i = 0; i < FFT_SIZE && from + i < length; i++) mono[i] += channel[from + i] / channels.length;
        }
        addPower(mono, 0, window, power);
    }
    return power;
}

/**
 * How strongly a reverb passes each frequency, averaged over its channels: the power of its consecutive segments
 * added up. For a unit-energy response the bins average to 1, so a reverb that only rings in the voice range
 * shows values above 1 there.
 */
export function responsePower(channels: Float32Array[]): Float64Array {
    const power = new Float64Array(FFT_SIZE / 2 + 1);
    for (const channel of channels) {
        for (let from = 0; from < channel.length; from += FFT_SIZE) addPower(channel, from, null, power);
    }
    for (let bin = 0; bin < power.length; bin++) power[bin] /= channels.length;
    return power;
}

/**
 * Gain that makes the reverb of `sound` exactly as loud as the sound itself, so a reverb level in dB means what it
 * says whatever the space and the voice: the ratio of the sound's power to the power it has after the reverb.
 */
export function wetCalibration(sound: Float64Array, response: Float64Array): number {
    let dry = 0;
    let wet = 0;
    for (let bin = 0; bin < sound.length; bin++) {
        dry += sound[bin];
        wet += sound[bin] * response[bin];
    }
    return dry > 0 && wet > 0 ? Math.sqrt(dry / wet) : 1;
}
