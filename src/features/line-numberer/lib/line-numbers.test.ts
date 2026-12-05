import { describe, expect, it } from 'vitest';
import { transformText, type LineNumberFormat } from './line-numbers';

const code = 'def f():\n    return 1\n\nid: 5\n';
const formats: LineNumberFormat[] = [
    'decimal-dot',
    'decimal-paren',
    'decimal-colon',
    'bracketed',
    'pipe',
    'padded-dot',
    'upper-alpha',
    'lower-alpha',
    'upper-roman',
    'lower-roman',
];

describe('transformText', () => {
    it.each(formats)('add then remove round-trips (%s)', (format) => {
        const added = transformText(code, 'add', format).output;
        expect(transformText(added, 'remove', format).output).toBe(code);
    });
    it('honours start number and skip blank', () => {
        expect(transformText('a\n\nb', 'add', 'decimal-dot', { startAt: 5, skipBlank: true }).output).toBe(
            '5. a\n\n6. b',
        );
        expect(transformText('a', 'add', 'upper-alpha', { startAt: 0, skipBlank: false }).output).toBe('A. a');
    });
    it('removes gutter numbers', () => {
        expect(transformText('  9  x\n 10      y', 'remove', 'decimal-dot').output).toBe('x\n    y');
    });
    it('leaves prose and code that only looks numbered', () => {
        const prose = 'Dr. Smith\nfor: x\n3.14 is pi\n10:30 meeting\n2024 was a year\nstd::cout';
        expect(transformText(prose, 'remove', 'decimal-dot').output).toBe(prose);
    });
});
