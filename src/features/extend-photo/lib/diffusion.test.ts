import { expect, it } from 'vitest';
import { alphasCumprod, ddimStep, ddimTimesteps, diffusionFrame, halfToFloat, latentMask } from './diffusion';

it('sizes the frame to multiples of 64 with the long side kept', () => {
    expect(diffusionFrame(600, 1067, 768)).toEqual({ width: 448, height: 768 });
    expect(diffusionFrame(2100, 900, 768)).toEqual({ width: 768, height: 320 });
});

it('visits the schedule from the noisiest step down to the first', () => {
    const steps = ddimTimesteps(20);
    expect(steps[0]).toBe(951);
    expect(steps.at(-1)).toBe(1);
    expect(alphasCumprod()[999]).toBeCloseTo(0.0047, 3);
});

it('recovers the clean latent when the noise prediction is exact', () => {
    const alphas = alphasCumprod();
    const clean = Float32Array.of(0.5, -1, 2);
    const noise = Float32Array.of(1, 0.3, -0.7);
    const a = alphas[501];
    const latent = clean.map((v, i) => Math.sqrt(a) * v + Math.sqrt(1 - a) * noise[i]);
    ddimStep(latent, noise, a, 1);
    expect(Array.from(latent, (v) => Number(v.toFixed(4)))).toEqual([0.5, -1, 2]);
});

it('asks the model to draw every latent cell that touches an unknown pixel', () => {
    const known = new Uint8Array(16 * 8).fill(1);
    known[7 * 16 + 9] = 0;
    expect(Array.from(latentMask(known, 16, 8))).toEqual([0, 1]);
});

it('reads half-precision numbers', () => {
    expect([halfToFloat(0x3c00), halfToFloat(0xc000), halfToFloat(0x3555)].map((v) => v.toFixed(3))).toEqual([
        '1.000',
        '-2.000',
        '0.333',
    ]);
});
