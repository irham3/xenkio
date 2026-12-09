import { describe, expect, it } from 'vitest';
import { closestFamily } from './image-text';

describe('closestFamily', () => {
    it('picks the family whose width is nearest the line on the page', () => {
        const widths = { sans: 120, serif: 100, mono: 160 };
        const measure = (_text: string, _size: number, family: keyof typeof widths) => widths[family];
        expect(closestFamily('Invoice', 12, 102, measure)).toBe('serif');
        expect(closestFamily('Invoice', 12, 150, measure)).toBe('mono');
    });
});
