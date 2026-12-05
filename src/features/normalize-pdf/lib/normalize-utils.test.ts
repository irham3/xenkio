import { describe, expect, it } from 'vitest';
import {
    buildNormalizedFilename,
    computePlacement,
    formatBytes,
    isValidPdfFile,
    resolveTargetDimensions,
} from './normalize-utils';

describe('resolveTargetDimensions', () => {
    it('returns portrait A4 by default', () => {
        expect(resolveTargetDimensions('a4', 'portrait')).toEqual({
            width: 595.28,
            height: 841.89,
        });
    });

    it('swaps width and height for landscape', () => {
        expect(resolveTargetDimensions('letter', 'landscape')).toEqual({
            width: 792,
            height: 612,
        });
    });

    it('falls back to A4 for unknown preset ids', () => {
        expect(resolveTargetDimensions('unknown', 'portrait')).toEqual({
            width: 595.28,
            height: 841.89,
        });
    });
});

describe('computePlacement', () => {
    it('fits a wide page inside a portrait target while preserving aspect ratio', () => {
        const rect = computePlacement(800, 400, 600, 800, 'fit');
        expect(rect.width).toBeCloseTo(600);
        expect(rect.height).toBeCloseTo(300);
        expect(rect.x).toBeCloseTo(0);
        expect(rect.y).toBeCloseTo(250);
    });

    it('fills the entire target page in fill mode', () => {
        const rect = computePlacement(800, 400, 600, 800, 'fill');
        expect(rect.width).toBeCloseTo(1600);
        expect(rect.height).toBeCloseTo(800);
        expect(rect.x).toBeCloseTo(-500);
        expect(rect.y).toBeCloseTo(0);
    });

    it('centers original dimensions without scaling in center mode', () => {
        const rect = computePlacement(400, 500, 600, 800, 'center');
        expect(rect).toEqual({ x: 100, y: 150, width: 400, height: 500 });
    });

    it('stretches to exact target dimensions in stretch mode', () => {
        const rect = computePlacement(400, 500, 600, 800, 'stretch');
        expect(rect).toEqual({ x: 0, y: 0, width: 600, height: 800 });
    });

    it('guards against zero or negative dimensions', () => {
        const rect = computePlacement(0, 500, 600, 800, 'fit');
        expect(rect).toEqual({ x: 0, y: 0, width: 600, height: 800 });
    });
});

describe('isValidPdfFile', () => {
    it('accepts application/pdf MIME type', () => {
        expect(isValidPdfFile({ name: 'doc', type: 'application/pdf' })).toBe(true);
    });

    it('accepts .PDF extension when MIME type is empty', () => {
        expect(isValidPdfFile({ name: 'SCAN.PDF', type: '' })).toBe(true);
    });

    it('rejects non-PDF files', () => {
        expect(isValidPdfFile({ name: 'photo.png', type: 'image/png' })).toBe(false);
    });
});

describe('buildNormalizedFilename', () => {
    it('strips .pdf case-insensitively and appends -normalized.pdf', () => {
        expect(buildNormalizedFilename('Invoice.PDF')).toBe('Invoice-normalized.pdf');
        expect(buildNormalizedFilename('report.pdf')).toBe('report-normalized.pdf');
    });
});

describe('formatBytes', () => {
    it('formats bytes, KB, and MB cleanly', () => {
        expect(formatBytes(512)).toBe('512 B');
        expect(formatBytes(2048)).toBe('2.0 KB');
        expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    });
});
