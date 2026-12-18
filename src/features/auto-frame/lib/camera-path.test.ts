import { describe, expect, it } from 'vitest';
import { cameraPath, findCuts, outputSize, type Framing } from './camera-path';

const FRAME = { width: 1920, height: 1080 };
const FPS = 30;
const PORTRAIT: Framing = { aspect: 9 / 16, faceHeights: 4, follow: 'everyone', settle: 0.5, maxZoom: 3 };
const face = (x: number, y = 400, size = 120) => ({ x, y, width: size, height: size });

describe('cameraPath', () => {
    it('holds still while a face only jitters', () => {
        const faces = Array.from({ length: 90 }, (_, i) => [face(900 + (i % 2 ? 6 : -6), 400 + (i % 3) * 4)]);
        const xs = cameraPath(faces, FRAME, FPS, PORTRAIT).map((crop) => crop.x);
        expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(1);
    });

    it('follows a face across the frame and keeps the crop inside the frame', () => {
        const faces = Array.from({ length: 150 }, (_, i) => [face(100 + i * 10)]);
        const crops = cameraPath(faces, FRAME, FPS, PORTRAIT);
        for (const [i, crop] of crops.entries()) {
            const [f] = faces[i];
            expect(crop.x).toBeGreaterThanOrEqual(0);
            expect(crop.x + crop.width).toBeLessThanOrEqual(FRAME.width + 1e-6);
            expect(crop.width / crop.height).toBeCloseTo(9 / 16);
            if (i > 15 && i < 135) {
                expect(f.x).toBeGreaterThanOrEqual(crop.x);
                expect(f.x + f.width).toBeLessThanOrEqual(crop.x + crop.width);
            }
        }
    });

    it('shows the whole height, centred, when nobody is found', () => {
        const [crop] = cameraPath([[], [], []], FRAME, FPS, PORTRAIT);
        expect(crop.height).toBeCloseTo(1080);
        expect(crop.x + crop.width / 2).toBeCloseTo(960);
    });
});

describe('cuts', () => {
    it('finds a cut but not steady fast motion', () => {
        const diffs = [0, 2, 3, 2, 60, 2, 3, ...Array(10).fill(30), 2];
        expect(findCuts(diffs)).toEqual([4]);
    });

    it('jumps to the new shot instead of panning across the cut', () => {
        const faces = Array.from({ length: 60 }, (_, i) => [face(i < 30 ? 300 : 1500)]);
        const crops = cameraPath(faces, FRAME, FPS, PORTRAIT, [30]);
        expect(crops[29].x).toBeLessThan(400);
        expect(crops[30].x).toBeGreaterThan(1200);
    });
});

describe('outputSize', () => {
    it('caps 4K at 1080p and keeps even sides', () => {
        expect(outputSize({ width: 3840, height: 2160 }, 9 / 16)).toEqual({ width: 1080, height: 1920 });
        expect(outputSize({ width: 1280, height: 720 }, 1)).toEqual({ width: 720, height: 720 });
    });
});
