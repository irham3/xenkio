/** Integrated loudness as EBU R128 / ITU-R BS.1770 measure it: K-weighted, gated, in LUFS. */

interface Biquad {
    b0: number;
    b1: number;
    b2: number;
    a1: number;
    a2: number;
}

/** The two K-weighting stages, worked out for any sample rate: a high shelf, then a high pass. */
function kWeighting(sampleRate: number): [Biquad, Biquad] {
    const shelfK = Math.tan((Math.PI * 1681.974450955533) / sampleRate);
    const shelfQ = 0.7071752369554196;
    const gain = 10 ** (3.999843853973347 / 20);
    const band = gain ** 0.4996667741545416;
    const shelfNorm = 1 + shelfK / shelfQ + shelfK * shelfK;
    const shelf = {
        b0: (gain + (band * shelfK) / shelfQ + shelfK * shelfK) / shelfNorm,
        b1: (2 * (shelfK * shelfK - gain)) / shelfNorm,
        b2: (gain - (band * shelfK) / shelfQ + shelfK * shelfK) / shelfNorm,
        a1: (2 * (shelfK * shelfK - 1)) / shelfNorm,
        a2: (1 - shelfK / shelfQ + shelfK * shelfK) / shelfNorm,
    };
    const passK = Math.tan((Math.PI * 38.13547087602444) / sampleRate);
    const passQ = 0.5003270373238773;
    const passNorm = 1 + passK / passQ + passK * passK;
    const highPass = {
        b0: 1,
        b1: -2,
        b2: 1,
        a1: (2 * (passK * passK - 1)) / passNorm,
        a2: (1 - passK / passQ + passK * passK) / passNorm,
    };
    return [shelf, highPass];
}

const toLufs = (power: number) => -0.691 + 10 * Math.log10(power);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Null for audio shorter than one 400 ms block or too quiet to measure. Surround weighting is not needed here. */
export function integratedLoudness(channels: Float32Array[], sampleRate: number): number | null {
    const hop = Math.round(sampleRate / 10);
    const length = channels[0]?.length ?? 0;
    const hops = Math.floor(length / hop);
    if (hops < 4) return null;
    const energy = new Float64Array(hops);
    const [shelf, pass] = kWeighting(sampleRate);
    for (const channel of channels) {
        let x1 = 0;
        let x2 = 0;
        let y1 = 0;
        let y2 = 0;
        let z1 = 0;
        let z2 = 0;
        for (let h = 0; h < hops; h++) {
            let sum = 0;
            for (let i = h * hop; i < (h + 1) * hop; i++) {
                const x = channel[i];
                const y = shelf.b0 * x + shelf.b1 * x1 + shelf.b2 * x2 - shelf.a1 * y1 - shelf.a2 * y2;
                const z = pass.b0 * y + pass.b1 * y1 + pass.b2 * y2 - pass.a1 * z1 - pass.a2 * z2;
                x2 = x1;
                x1 = x;
                y2 = y1;
                y1 = y;
                z2 = z1;
                z1 = z;
                sum += z * z;
            }
            energy[h] += sum;
        }
    }
    const blocks: number[] = [];
    for (let h = 0; h + 4 <= hops; h++) {
        blocks.push((energy[h] + energy[h + 1] + energy[h + 2] + energy[h + 3]) / (4 * hop));
    }
    const audible = blocks.filter((power) => power > 0 && toLufs(power) > -70);
    if (audible.length === 0) return null;
    const relative = toLufs(mean(audible)) - 10;
    return toLufs(mean(audible.filter((power) => toLufs(power) > relative)));
}
