import { describe, expect, it } from 'vitest';
import { detectDelimiter, displayWidth, generateTable, parseTable, type TableOptions } from './ascii-table';

const options: TableOptions = {
    style: 'ascii',
    hasHeader: true,
    rowSeparators: false,
    align: 'auto',
    maxColumnWidth: 8,
};
const table = (text: string, overrides: Partial<TableOptions> = {}) =>
    generateTable(parseTable(text, 'auto', true), { ...options, ...overrides });

describe('ascii table', () => {
    it('renders ascii, unicode and markdown styles', () => {
        expect(table('a,n\nb,10')).toBe('+-----+-----+\n| a   |   n |\n+-----+-----+\n| b   |  10 |\n+-----+-----+');
        expect(table('a,n\nb,10', { style: 'unicode' }).split('\n')[0]).toBe('┌─────┬─────┐');
        expect(table('a,n\nx|y,10', { style: 'markdown', align: 'center' })).toBe(
            '|  a   |  n  |\n| :--: | :-: |\n| x\\|y | 10  |',
        );
    });
    it.each([
        ['abc', 3],
        ['漢字', 4],
        ['é', 1],
        ['👨‍👩‍👧', 2],
        ['🇮🇩', 2],
        ['한', 2],
    ])('displayWidth(%s)', (text, width) => {
        expect(displayWidth(text)).toBe(width);
    });
    it('keeps every line equally wide with wide characters and wrapping', () => {
        const wide = table('name,note\n漢字漢字漢字,👨‍👩‍👧 café verylongunbrokenword');
        expect(new Set(wide.split('\n').map(displayWidth)).size).toBe(1);
        expect(table('h\nabcd efg hi')).toContain('| abcd efg |');
    });
    it('parses quotes and pasted pipe tables', () => {
        expect(parseTable('a,b\n5" pipe,"x, ""y"""', 'auto', true)[1]).toEqual(['5" pipe', 'x, "y"']);
        expect(parseTable('| a | b |\n|---|:--:|\n|   | 2 |', 'auto', true)).toEqual([
            ['a', 'b'],
            ['', '2'],
        ]);
        expect(table(table('a,b\n1,2'))).toBe(table('a,b\n1,2'));
    });
    it('detects the delimiter', () => {
        expect(detectDelimiter('Name,Notes\nA,x; y; z; w')).toBe(',');
        expect(detectDelimiter('a;b\n1,5;2,5')).toBe(';');
    });
    it('parses 200k rows without overflowing the stack', () => {
        expect(parseTable('a\n'.repeat(200_000), ',', true)).toHaveLength(200_000);
    });
});
