import { describe, expect, it } from 'vitest';
import { buildTriangleStyle, toDeclarations } from './triangle';

describe('buildTriangleStyle', () => {
    it('splits odd sizes without losing a pixel', () => {
        const css = Object.fromEntries(
            toDeclarations(buildTriangleStyle({ direction: 'top', width: 51, height: 40, color: '#000' })),
        );
        expect(css['border-left']).toBe('25px solid transparent');
        expect(css['border-right']).toBe('26px solid transparent');
        expect(css['border-bottom']).toBe('40px solid #000');
    });
});
