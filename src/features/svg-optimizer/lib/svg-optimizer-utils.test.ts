import { describe, expect, it } from 'vitest';
import { containsSvgElement, formatBytes, formatSizeChange, toPreviewUrl } from './svg-optimizer-utils';

describe('svg optimizer helpers', () => {
    it('formats sizes and changes', () => {
        expect(formatBytes(0)).toBe('0 B');
        expect(formatBytes(1536)).toBe('1.5 KB');
        expect(formatSizeChange(200, 100)).toBe('-50.0%');
        expect(formatSizeChange(100, 103)).toBe('+3.0%');
        expect(formatSizeChange(0, 5)).toBe('0.0%');
    });

    it('detects a real svg element, including a prefixed one', () => {
        expect(containsSvgElement('<svg viewBox="0 0 1 1"/>')).toBe(true);
        expect(containsSvgElement('<s:svg xmlns:s="x"></s:svg>')).toBe(true);
        expect(containsSvgElement('<div>svg</div>')).toBe(false);
    });

    it('adds the namespace to the preview and survives a lone surrogate', () => {
        expect(decodeURIComponent(toPreviewUrl('<svg width="1"/>') ?? '')).toContain(
            'xmlns="http://www.w3.org/2000/svg"',
        );
        expect(toPreviewUrl('<svg xmlns="http://www.w3.org/2000/svg"/>')).not.toContain(
            'xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20xmlns',
        );
        expect(toPreviewUrl('<svg>\ud800</svg>')).toBeNull();
    });
});
