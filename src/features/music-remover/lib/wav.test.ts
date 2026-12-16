import { describe, expect, it } from 'vitest';
import { formatMediaDuration, parseTimeInput, validateTrimRange } from './trim';
import { encodeWav, mixChannels, parseWav } from './wav';

describe('music-remover wav utilities', () => {
    it('round-trips stereo PCM samples through encodeWav and parseWav', () => {
        const left = new Float32Array([0, 0.5, -0.5, 0.25]);
        const right = new Float32Array([0, -0.25, 0.25, -0.5]);
        const wav = encodeWav([left, right], 44100);
        const parsed = parseWav(wav);

        expect(parsed.sampleRate).toBe(44100);
        expect(parsed.channels).toHaveLength(2);
        expect(parsed.channels[0].length).toBe(4);
        expect(parsed.channels[0][1]).toBeCloseTo(0.5, 3);
        expect(parsed.channels[1][3]).toBeCloseTo(-0.5, 3);
    });

    it('blends original and clean channels by strength percentage', () => {
        const orig = [new Float32Array([1, -1])];
        const clean = [new Float32Array([0, 1])];

        const fullClean = mixChannels(orig, clean, 100);
        expect(fullClean[0][0]).toBeCloseTo(0, 5);
        expect(fullClean[0][1]).toBeCloseTo(1, 5);

        const halfMix = mixChannels(orig, clean, 50);
        expect(halfMix[0][0]).toBeCloseTo(0.5, 5);
        expect(halfMix[0][1]).toBeCloseTo(0, 5);

        const fullOrig = mixChannels(orig, clean, 0);
        expect(fullOrig[0][0]).toBeCloseTo(1, 5);
        expect(fullOrig[0][1]).toBeCloseTo(-1, 5);
    });
});

describe('music-remover trim utilities', () => {
    it('parses seconds, MM:SS, and HH:MM:SS formats', () => {
        expect(parseTimeInput('')).toBeNull();
        expect(parseTimeInput('15')).toBe(15);
        expect(parseTimeInput('01:30')).toBe(90);
        expect(parseTimeInput('1:02:03')).toBe(3723);
        expect(Number.isNaN(parseTimeInput('bad'))).toBe(true);
    });

    it('formats durations cleanly', () => {
        expect(formatMediaDuration(15)).toBe('00:15');
        expect(formatMediaDuration(90)).toBe('01:30');
        expect(formatMediaDuration(3661)).toBe('1:01:01');
    });

    it('validates and clamps trim ranges against file duration', () => {
        expect(validateTrimRange('00:10', '00:05', 60).valid).toBe(false);
        expect(validateTrimRange('01:10', '', 60).valid).toBe(false);

        const clamped = validateTrimRange('00:10', '02:00', 60);
        expect(clamped.valid).toBe(true);
        if (clamped.valid) {
            expect(clamped.trim.startSec).toBe(10);
            expect(clamped.trim.endSec).toBe(60);
        }
    });
});
