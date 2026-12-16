import { describe, expect, it } from 'vitest';
import { appendOutput, newLineAt, parseNotebook, serializeNotebook } from './notebook';

const file = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: { custom: true },
    cells: [
        { cell_type: 'markdown', id: 'a', metadata: {}, source: ['# Title\n', 'text'] },
        { cell_type: 'code', id: 'b', metadata: { tags: ['x'] }, source: 'print(1)', execution_count: 3, outputs: [] },
    ],
};

describe('notebook format', () => {
    it('keeps what it read when written back', () => {
        const written = JSON.parse(serializeNotebook(parseNotebook(JSON.stringify(file))));
        expect(written.metadata).toEqual({ custom: true });
        expect(written.cells[0]).toEqual(file.cells[0]);
        expect(written.cells[1]).toEqual({ ...file.cells[1], source: ['print(1)'] });
    });

    it('refuses files that are not format 4 notebooks', () => {
        expect(() => parseNotebook('{')).toThrow(/valid JSON/);
        expect(() => parseNotebook('{"nbformat":3,"worksheets":[]}')).toThrow(/format 4/);
    });

    it('joins printed chunks and indents after a colon', () => {
        const chunk = { output_type: 'stream', name: 'stdout', text: 'a' };
        expect(appendOutput([chunk], chunk)).toEqual([{ ...chunk, text: 'aa' }]);
        expect(newLineAt('    if x:', 9)).toBe('\n        ');
    });
});
