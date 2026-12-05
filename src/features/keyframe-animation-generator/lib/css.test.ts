import { describe, expect, it } from 'vitest';
import { buildKeyframesRule, safeAnimationName } from './css';

describe('keyframes css', () => {
    it('sorts offsets, merges duplicates and strips braces', () => {
        const css = buildKeyframesRule('x', [
            { offset: 100, properties: [{ property: 'opacity', value: '1;' }] },
            {
                offset: 0,
                properties: [
                    { property: 'opacity', value: '0' },
                    { property: 'transform', value: 'a} body{x:y' },
                ],
            },
            { offset: 0, properties: [{ property: 'opacity', value: '0.2' }] },
        ]);
        expect(css).toBe(
            '@keyframes x {\n  0% {\n    transform: a bodyx:y;\n    opacity: 0.2;\n  }\n\n  100% {\n    opacity: 1;\n  }\n}',
        );
    });
    it('avoids reserved and invalid names', () => {
        expect(safeAnimationName('ease')).toBe('anim-ease');
        expect(safeAnimationName('1bad')).toBe('anim-1bad');
        expect(safeAnimationName('fade-in')).toBe('fade-in');
    });
});
