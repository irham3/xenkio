import { describe, expect, it } from 'vitest';
import { toCell, toCsvText } from './export';
import { findTables, toGrid, type PageText, type TextItem } from './tables';

const at = (text: string, x: number, y: number): TextItem => ({ text, x, y, width: text.length * 5, height: 10 });

/** Rows of cells at fixed column positions, 20 points apart. */
const page = (number: number, rows: string[][], extra: TextItem[] = []): PageText => ({
    number,
    width: 600,
    height: 800,
    items: [
        ...extra,
        ...rows.flatMap((row, r) => row.flatMap((text, c) => (text ? [at(text, 50 + c * 120, 100 + r * 20)] : []))),
    ],
});

describe('PDF tables', () => {
    it('does not offer a bullet or lettered list as a table', () => {
        const bullets = [
            ['●', 'The first recommendation is long enough to wrap'],
            ['', 'onto a second line.'],
            ['●', 'The second recommendation.'],
        ];
        const lettered = [
            ['a.', 'First finding'],
            ['b.', 'Second finding'],
        ];

        expect(findTables([page(1, bullets), page(2, lettered)])).toEqual([]);
    });

    it('finds columns, keeps empty cells and leaves the title out', () => {
        const rows = [
            ['Item', 'Qty', 'Price'],
            ['Paper A4', '5', '4.50'],
            ['Ink', '', '12.00'],
        ];

        const [table] = findTables([page(1, rows, [at('Stock report for March', 50, 40)])]);

        expect(toGrid(table).rows).toEqual(rows);
    });

    it('records a heading that covers two columns as a merged cell', () => {
        const body = [
            ['Region', 'Q1', 'Q2'],
            ['North', '10', '12'],
            ['South', '8', '9'],
            ['East', '7', '11'],
        ];
        const heading = { text: 'Sales', x: 170, y: 80, width: 140, height: 10 };

        const [table] = findTables([page(1, body, [heading])]);
        const grid = toGrid(table);

        expect(grid.rows[0]).toEqual(['', 'Sales', '']);
        expect(grid.merges).toEqual([{ row: 0, from: 1, to: 2 }]);
    });

    it('joins a table that carries on overleaf and drops the repeated header', () => {
        const header = ['Name', 'City'];
        const tables = findTables([
            page(1, [header, ['Ani', 'Solo'], ['Budi', 'Medan']]),
            page(2, [header, ['Citra', 'Ambon']]),
        ]);

        expect(tables).toHaveLength(1);
        expect(toGrid(tables[0]).rows.map((row) => row[0])).toEqual(['Name', 'Ani', 'Budi', 'Citra']);
    });

    it('only turns unambiguous text into numbers', () => {
        expect([toCell('12.50'), toCell('007'), toCell('1,234')]).toEqual([12.5, '007', '1,234']);
    });

    it('stops text from running as a formula in a CSV', () => {
        const formulas = ['=1+1', '-2+cmd', '+SUM(A1)', '@x'];

        expect(formulas.map(toCsvText)).toEqual(formulas.map((text) => `'${text}`));
        expect(['-12', '+1,250.50', '-3%'].map(toCsvText)).toEqual(['-12', '+1,250.50', '-3%']);
    });
});
