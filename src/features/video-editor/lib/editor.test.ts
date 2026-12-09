import { describe, expect, it } from 'vitest';
import type { SourceInfo } from '../types';
import { centeredCrop, resizeCrop, snapEven } from './crop';
import { atempoChain } from './ffmpeg-args';
import { nearestKeyframe } from './keyframes';
import { initialEdit, planLossless } from './plan';
import { formatTime, parseTime } from './time';
import { TimeStretcher } from './time-stretch';

const frame = { width: 1920, height: 1080 };

describe('parseTime', () => {
    it('reads seconds, m:ss and h:mm:ss with decimals', () => {
        expect(parseTime('75.5')).toBe(75.5);
        expect(parseTime('1:15.5')).toBe(75.5);
        expect(parseTime('0:01:15')).toBe(75);
        expect(parseTime(' 2,25 ')).toBe(2.25);
    });

    it('rejects text that is not a time', () => {
        for (const text of ['', 'abc', '1:75', '1:2:3:4', '-3', '1:']) expect(parseTime(text)).toBeNull();
    });

    it('round-trips with formatTime, including the carry at a full minute', () => {
        expect(formatTime(59.96)).toBe('1:00.0');
        expect(formatTime(3725.25, 2)).toBe('1:02:05.25');
        expect(parseTime(formatTime(754.3))).toBeCloseTo(754.3);
    });
});

describe('crop maths', () => {
    it('centres the largest 9:16 crop with even dimensions', () => {
        const crop = centeredCrop(frame, 9 / 16);
        expect(crop.height).toBe(1080);
        expect(crop.width % 2).toBe(0);
        expect(crop.left % 2).toBe(0);
        expect(crop.width / crop.height).toBeCloseTo(9 / 16, 2);
        expect(crop.left + crop.width / 2).toBeCloseTo(960, -1);
    });

    it('snaps odd values to even ones inside the frame', () => {
        expect(snapEven({ left: 1915, top: 3, width: 101, height: 57 }, frame)).toEqual({
            left: 1820,
            top: 2,
            width: 100,
            height: 56,
        });
    });

    it('keeps the ratio and the opposite corner when a corner is dragged', () => {
        const start = { left: 100, top: 100, width: 400, height: 400 };
        const next = resizeCrop(start, 'se', 300, 50, 1, frame);
        expect(next.left).toBe(100);
        expect(next.top).toBe(100);
        expect(next.width).toBe(next.height);
        expect(next.width).toBe(700);
    });

    it('stops at the frame edge without losing the ratio', () => {
        const start = { left: 0, top: 0, width: 160, height: 90 };
        const next = resizeCrop(start, 'se', 5000, 5000, 16 / 9, frame);
        expect(next.width).toBeCloseTo(1920);
        expect(next.height).toBeCloseTo(1080);
    });

    it('never shrinks a free crop below the minimum', () => {
        const next = resizeCrop({ left: 10, top: 10, width: 100, height: 100 }, 'nw', 500, 500, null, frame);
        expect(next.width).toBe(32);
        expect(next.left + next.width).toBe(110);
    });
});

describe('nearestKeyframe', () => {
    const keys = [0, 2, 4, 6];
    it('picks the closer keyframe, the earlier on a tie', () => {
        expect(nearestKeyframe(keys, 2.9)).toBe(2);
        expect(nearestKeyframe(keys, 3.1)).toBe(4);
        expect(nearestKeyframe(keys, 3)).toBe(2);
        expect(nearestKeyframe(keys, 9)).toBe(6);
    });

    it('only uses keyframes before the out point', () => {
        expect(nearestKeyframe(keys, 3.9, 3.95)).toBe(2);
        expect(nearestKeyframe([5], 1, 4)).toBeNull();
    });
});

describe('planLossless', () => {
    const info: SourceInfo = {
        name: 'a.mp4',
        size: 1,
        duration: 10,
        ...frame,
        frameRate: 30,
        hasAudio: true,
        videoCodec: 'avc',
        audioCodec: 'aac',
        keyframes: [0, 2, 4, 6, 8],
    };

    it('copies a trim with mute, starting on the nearest keyframe', () => {
        const plan = planLossless(info, { ...initialEdit(info), start: 4.6, end: 9, muted: true });
        expect(plan).toEqual({ start: 4, reason: null });
    });

    it('re-encodes when the frame changes or an exact cut is asked for', () => {
        const base = initialEdit(info);
        expect(planLossless(info, { ...base, crop: centeredCrop(frame, 1) }).start).toBeNull();
        expect(planLossless(info, { ...base, speed: 2 }).reason).toMatch(/speed/);
        expect(planLossless(info, { ...base, exact: true }).reason).toMatch(/Exact/);
    });
});

describe('audio speed', () => {
    it('chains atempo steps inside 0.5 to 2', () => {
        expect(atempoChain(4)).toEqual(['atempo=2', 'atempo=2']);
        expect(atempoChain(0.25)).toEqual(['atempo=0.5', 'atempo=0.5']);
        expect(atempoChain(1)).toEqual([]);
    });

    it('stretches a tone to the expected length without changing its pitch', () => {
        const rate = 48_000;
        const input = new Float32Array(rate * 2).map((_, i) => Math.sin((2 * Math.PI * 440 * i) / rate));
        for (const speed of [0.5, 2]) {
            const stretcher = new TimeStretcher(1, rate, speed);
            const parts: Float32Array[] = [];
            // Pushed in decoder-sized chunks, as during an export
            for (let at = 0; at < input.length; at += 1024) parts.push(stretcher.push([input.slice(at, at + 1024)])[0]);
            parts.push(stretcher.flush()[0]);
            const out = Float32Array.from(parts.flatMap((part) => Array.from(part)));
            // Within 0.1 s: the last part of a frame waits for audio that never comes
            expect(Math.abs(out.length / rate - 2 / speed)).toBeLessThan(0.1);
            // Zero crossings per second stay near 880 for a 440 Hz tone
            const middle = out.subarray(rate / 4, rate / 4 + rate / 2);
            let crossings = 0;
            for (let i = 1; i < middle.length; i++) if (middle[i - 1] < 0 !== middle[i] < 0) crossings++;
            expect(crossings * 2).toBeGreaterThan(860);
            expect(crossings * 2).toBeLessThan(900);
        }
    });
});
