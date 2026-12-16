// STFT and chunking shared by the separation models. All FFT sizes here are powers of two.

const twiddles = new Map<number, { cos: Float32Array; sin: Float32Array }>();

function twiddle(n: number) {
    let table = twiddles.get(n);
    if (!table) {
        table = { cos: new Float32Array(n / 2), sin: new Float32Array(n / 2) };
        for (let i = 0; i < n / 2; i++) {
            const angle = (-2 * Math.PI * i) / n;
            table.cos[i] = Math.cos(angle);
            table.sin[i] = Math.sin(angle);
        }
        twiddles.set(n, table);
    }
    return table;
}

/** In-place radix-2 FFT. The inverse is scaled by 1/n. */
export function fft(re: Float32Array, im: Float32Array, inverse: boolean): void {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            const swapRe = re[i];
            re[i] = re[j];
            re[j] = swapRe;
            const swapIm = im[i];
            im[i] = im[j];
            im[j] = swapIm;
        }
    }

    const { cos, sin } = twiddle(n);
    for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1;
        const step = n / size;
        for (let i = 0; i < n; i += size) {
            for (let j = 0; j < half; j++) {
                const c = cos[j * step];
                const s = inverse ? -sin[j * step] : sin[j * step];
                const a = i + j;
                const b = a + half;
                const tRe = re[b] * c - im[b] * s;
                const tIm = re[b] * s + im[b] * c;
                re[b] = re[a] - tRe;
                im[b] = im[a] - tIm;
                re[a] += tRe;
                im[a] += tIm;
            }
        }
    }

    if (inverse) {
        for (let i = 0; i < n; i++) {
            re[i] /= n;
            im[i] /= n;
        }
    }
}

const hann = (n: number) => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));

/** Complex bins of one signal, stored as `frame * bins + bin`. */
export interface Spectrogram {
    bins: number;
    frames: number;
    re: Float32Array;
    im: Float32Array;
}

/** Centred STFT with a periodic Hann window and reflected edges, as PyTorch does it. */
export function stft(signal: Float32Array, nFft: number, hop: number): Spectrogram {
    const n = signal.length;
    const pad = nFft / 2;
    const bins = pad + 1;
    const frames = 1 + Math.floor(n / hop);
    const window = hann(nFft);
    const re = new Float32Array(frames * bins);
    const im = new Float32Array(frames * bins);
    const frameRe = new Float32Array(nFft);
    const frameIm = new Float32Array(nFft);
    const period = 2 * n - 2;

    for (let f = 0; f < frames; f++) {
        for (let i = 0; i < nFft; i++) {
            const wrapped = (((f * hop + i - pad) % period) + period) % period;
            frameRe[i] = signal[wrapped < n ? wrapped : period - wrapped] * window[i];
        }
        frameIm.fill(0);
        fft(frameRe, frameIm, false);
        re.set(frameRe.subarray(0, bins), f * bins);
        im.set(frameIm.subarray(0, bins), f * bins);
    }

    return { bins, frames, re, im };
}

export function istft({ bins, frames, re, im }: Spectrogram, nFft: number, hop: number, length: number): Float32Array {
    const pad = nFft / 2;
    const window = hann(nFft);
    const out = new Float32Array(nFft + hop * (frames - 1));
    const weight = new Float32Array(out.length);
    const frameRe = new Float32Array(nFft);
    const frameIm = new Float32Array(nFft);

    for (let f = 0; f < frames; f++) {
        for (let k = 0; k < bins; k++) {
            frameRe[k] = re[f * bins + k];
            frameIm[k] = im[f * bins + k];
        }
        for (let k = 1; k < pad; k++) {
            frameRe[nFft - k] = frameRe[k];
            frameIm[nFft - k] = -frameIm[k];
        }
        fft(frameRe, frameIm, true);
        for (let i = 0; i < nFft; i++) {
            out[f * hop + i] += frameRe[i] * window[i];
            weight[f * hop + i] += window[i] * window[i];
        }
    }

    const signal = new Float32Array(length);
    for (let i = 0; i < length && i + pad < out.length; i++) {
        signal[i] = weight[i + pad] > 1e-8 ? out[i + pad] / weight[i + pad] : 0;
    }
    return signal;
}

/**
 * Runs a fixed-length model over a whole stereo track: chunks overlap (by half unless `step` says
 * otherwise), the last one ends at the end of the track, and a Hamming cross-fade hides the seams.
 * The model may answer with any number of channels, for example two per stem.
 */
export async function separateInChunks(
    channels: [Float32Array, Float32Array],
    chunkLength: number,
    run: (chunk: [Float32Array, Float32Array], index: number, count: number) => Promise<Float32Array[]>,
    step = Math.floor(chunkLength / 2),
): Promise<Float32Array[]> {
    const total = channels[0].length;
    const last = Math.max(0, total - chunkLength);
    const starts: number[] = [];
    for (let start = 0; start < last; start += step) starts.push(start);
    starts.push(last);

    let out: Float32Array[] = [];
    const weights = new Float32Array(total);
    const fade = Float32Array.from(
        { length: chunkLength },
        (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (chunkLength - 1)),
    );

    for (const [index, start] of starts.entries()) {
        const length = Math.min(chunkLength, total - start);
        const chunk: [Float32Array, Float32Array] = [new Float32Array(chunkLength), new Float32Array(chunkLength)];
        chunk[0].set(channels[0].subarray(start, start + length));
        chunk[1].set(channels[1].subarray(start, start + length));

        const separated = await run(chunk, index, starts.length);
        if (index === 0) out = separated.map(() => new Float32Array(total));
        for (let i = 0; i < length; i++) {
            for (let c = 0; c < out.length; c++) out[c][start + i] += separated[c][i] * fade[i];
            weights[start + i] += fade[i];
        }
    }

    for (const channel of out) {
        for (let i = 0; i < total; i++) channel[i] /= weights[i];
    }
    return out;
}
