import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../constants';
import { MIN_VIDEO_KBPS, outputDimensions, planOutput } from './plan';

// 100 s of 1080p video at 8 Mbps is 100 MB
const source = { size: 100_000_000, duration: 100, width: 1920, height: 1080 };

describe('planOutput', () => {
    it('halves the size at the same resolution for the balanced goal', () => {
        const plan = planOutput(source, { ...DEFAULT_SETTINGS, audioMode: 'copy' });
        expect(plan).toMatchObject({ width: 1920, height: 1080, kbps: 4000 });
        expect(plan.bytes).toBeCloseTo(50_000_000, -5);
    });

    it('lands on the requested target size', () => {
        const plan = planOutput(source, { ...DEFAULT_SETTINGS, audioMode: 'copy', targetBytes: 20_000_000 });
        expect(plan.bytes).toBeCloseTo(20_000_000, -5);
        expect(plan.clamped).toBe(false);
    });

    it('shrinks the estimate when the resolution drops', () => {
        const same = planOutput(source, { ...DEFAULT_SETTINGS, audioMode: 'copy' });
        const hd = planOutput(source, { ...DEFAULT_SETTINGS, audioMode: 'copy', resolution: '720' });
        expect(hd.bytes).toBeLessThan(same.bytes);
        expect(hd).toMatchObject({ width: 1280, height: 720 });
    });

    it('clamps an impossible target and flags a low quality result', () => {
        const plan = planOutput(source, { ...DEFAULT_SETTINGS, audioMode: 'copy', targetBytes: 100_000 });
        expect(plan.kbps).toBe(MIN_VIDEO_KBPS);
        expect(plan.clamped).toBe(true);
        expect(plan.quality).toBe('low');
    });
});

describe('outputDimensions', () => {
    it('never upscales', () => {
        expect(outputDimensions({ width: 1280, height: 720 }, '1080')).toEqual({ width: 1280, height: 720 });
    });

    it('measures the resolution on the shorter side for tall and wide video alike', () => {
        expect(outputDimensions({ width: 1080, height: 1920 }, '1080')).toEqual({ width: 1080, height: 1920 });
        expect(outputDimensions({ width: 1080, height: 1920 }, '720')).toEqual({ width: 720, height: 1280 });
        expect(outputDimensions({ width: 1920, height: 1080 }, '720')).toEqual({ width: 1280, height: 720 });
        expect(outputDimensions({ width: 2160, height: 3840 }, '1080')).toEqual({ width: 1080, height: 1920 });
    });
});
