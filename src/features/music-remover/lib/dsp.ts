// 512-point Radix-2 FFT and 7680-point Mixed-Radix FFT (15 x 512) for GTCRN & MDX-Net.

export const N_FFT_512 = 512;
export const bitRev512 = new Uint16Array(N_FFT_512);
const cos512 = new Float32Array(N_FFT_512 / 2);
const sin512 = new Float32Array(N_FFT_512 / 2);

{
    const bits = 9;
    for (let i = 0; i < N_FFT_512; i++) {
        let rev = 0;
        for (let j = 0; j < bits; j++) {
            if ((i >> j) & 1) rev |= 1 << (bits - 1 - j);
        }
        bitRev512[i] = rev;
    }
    for (let i = 0; i < N_FFT_512 / 2; i++) {
        const a = (-2.0 * Math.PI * i) / N_FFT_512;
        cos512[i] = Math.cos(a);
        sin512[i] = Math.sin(a);
    }
}

export function fft512InPlace(re: Float32Array, im: Float32Array, inverse: boolean): void {
    for (let size = 2; size <= N_FFT_512; size <<= 1) {
        const half = size >> 1;
        const step = N_FFT_512 / size;
        for (let i = 0; i < N_FFT_512; i += size) {
            for (let j = 0; j < half; j++) {
                const k = j * step;
                const c = cos512[k];
                const s = inverse ? -sin512[k] : sin512[k];
                const idx1 = i + j;
                const idx2 = idx1 + half;
                const tRe = re[idx2] * c - im[idx2] * s;
                const tIm = re[idx2] * s + im[idx2] * c;
                re[idx2] = re[idx1] - tRe;
                im[idx2] = im[idx1] - tIm;
                re[idx1] += tRe;
                im[idx1] += tIm;
            }
        }
    }
    if (inverse) {
        const inv = 1.0 / N_FFT_512;
        for (let i = 0; i < N_FFT_512; i++) {
            re[i] *= inv;
            im[i] *= inv;
        }
    }
}

export const MDX_N_FFT = 7680;
const MDX_R = 15;
const MDX_M = 512;
export const MDX_HOP = 1024;
export const MDX_DIM_F = 3072;
export const MDX_DIM_T = 256;
export const MDX_CHUNK_SAMPLES = (MDX_DIM_T - 1) * MDX_HOP; // 261120 (~5.92s at 44.1kHz)
export const MDX_PAD_LEN = MDX_N_FFT / 2; // 3840

const tw7680Re = new Float32Array(MDX_R * MDX_M);
const tw7680Im = new Float32Array(MDX_R * MDX_M);
const w15Re = new Float32Array(MDX_R * MDX_R);
const w15Im = new Float32Array(MDX_R * MDX_R);

{
    for (let n1 = 0; n1 < MDX_R; n1++) {
        for (let k2 = 0; k2 < MDX_M; k2++) {
            const a = (-2.0 * Math.PI * n1 * k2) / MDX_N_FFT;
            tw7680Re[n1 * MDX_M + k2] = Math.cos(a);
            tw7680Im[n1 * MDX_M + k2] = Math.sin(a);
        }
    }
    for (let k1 = 0; k1 < MDX_R; k1++) {
        for (let n1 = 0; n1 < MDX_R; n1++) {
            const a = (-2.0 * Math.PI * k1 * n1) / MDX_R;
            w15Re[k1 * MDX_R + n1] = Math.cos(a);
            w15Im[k1 * MDX_R + n1] = Math.sin(a);
        }
    }
}

const mdxSubRe = new Float32Array(MDX_R * MDX_M);
const mdxSubIm = new Float32Array(MDX_R * MDX_M);
const mdxTmpRe = new Float32Array(MDX_M);
const mdxTmpIm = new Float32Array(MDX_M);

export function fft7680(
    inRe: Float32Array,
    inIm: Float32Array | null,
    outRe: Float32Array,
    outIm: Float32Array | null,
    inverse: boolean,
): void {
    const sgn = inverse ? -1.0 : 1.0;

    for (let n1 = 0; n1 < MDX_R; n1++) {
        for (let n2 = 0; n2 < MDX_M; n2++) {
            const r = bitRev512[n2];
            const srcIdx = n1 + MDX_R * r;
            mdxTmpRe[n2] = inRe[srcIdx];
            mdxTmpIm[n2] = inIm ? inIm[srcIdx] : 0;
        }
        fft512InPlace(mdxTmpRe, mdxTmpIm, inverse);

        const rowOff = n1 * MDX_M;
        for (let k2 = 0; k2 < MDX_M; k2++) {
            const twR = tw7680Re[rowOff + k2];
            const twI = sgn * tw7680Im[rowOff + k2];
            const rVal = mdxTmpRe[k2];
            const iVal = mdxTmpIm[k2];
            mdxSubRe[rowOff + k2] = rVal * twR - iVal * twI;
            mdxSubIm[rowOff + k2] = rVal * twI + iVal * twR;
        }
    }

    const scale = inverse ? 1.0 / MDX_R : 1.0;
    for (let k1 = 0; k1 < MDX_R; k1++) {
        const wOff = k1 * MDX_R;
        for (let k2 = 0; k2 < MDX_M; k2++) {
            let sumRe = 0;
            let sumIm = 0;
            for (let n1 = 0; n1 < MDX_R; n1++) {
                const subIdx = n1 * MDX_M + k2;
                const wR = w15Re[wOff + n1];
                const wI = sgn * w15Im[wOff + n1];
                const xR = mdxSubRe[subIdx];
                const xI = mdxSubIm[subIdx];
                sumRe += xR * wR - xI * wI;
                sumIm += xR * wI + xI * wR;
            }
            const outIdx = k1 * MDX_M + k2;
            outRe[outIdx] = sumRe * scale;
            if (outIm) outIm[outIdx] = sumIm * scale;
        }
    }
}
