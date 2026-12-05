import { describe, expect, it } from 'vitest';
import type { ChartType, PivotConfig } from '../types';
import {
    analyzeDataset,
    buildChart,
    detectDecimal,
    parseDate,
    parseNumber,
    recommendCharts,
    summarize,
} from './data-analyzer';

const headers = ['Customer ID', 'Zip', 'Year', 'Date', 'Region', 'Sales', 'Unit Price'];
const rows = [
    ['101', '00501', '2023', '2024-02-01', 'N', '10', '4'],
    ['102', '00501', '2023', '2024-01-01', 'N', '', '6'],
    ['103', '10001', '2024', '2024-01-01', 'S', '-5', '8'],
    ['104', '10001', '2024', '2024-03-01', 'S', '30', '2'],
].map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i]])));
const analysis = analyzeDataset(headers, rows);

const chart = (type: ChartType, pivot: PivotConfig) => {
    const built = buildChart({ id: 'c', type, pivot }, analysis);
    if (!built) throw new Error('no chart');
    return built;
};

describe('number and date parsing', () => {
    it('reads amounts in several locales', () => {
        expect(parseNumber('1,234', '.')).toBe(1234);
        expect(parseNumber('1.234,56', ',')).toBe(1234.56);
        expect(parseNumber('-Rp 1.500.000', ',')).toBe(-1500000);
        expect(parseNumber('($1,234.50)')).toBe(-1234.5);
        expect(parseNumber('45%')).toBe(45);
        expect(parseNumber('1,00,000')).toBe(100000);
        for (const bad of ['1,2,3', '0x1F', '12 apples', '2024-01-15', '', 'Infinity']) {
            expect(parseNumber(bad)).toBeNaN();
        }
        expect(detectDecimal(['1.500', '2,5'])).toBe(',');
        expect(detectDecimal(['1,234', '12.5'])).toBe('.');
        expect(detectDecimal(['1.500'])).toBeNull();
    });

    it('reads dates as wall-clock UTC and rejects impossible ones', () => {
        expect(parseDate('2024-01-15')).toBe(Date.UTC(2024, 0, 15));
        expect(parseDate('03/04/2024')).toBe(Date.UTC(2024, 3, 3));
        expect(parseDate('03/04/2024', false)).toBe(Date.UTC(2024, 2, 4));
        expect(parseDate('15 Agustus 2024')).toBe(Date.UTC(2024, 7, 15));
        expect(parseDate('31/02/2024')).toBeNull();
        expect(parseDate('Product 1')).toBeNull();
    });
});

describe('dataset analysis', () => {
    it('never sums IDs, zip codes or years', () => {
        expect(analysis.schema.map((c) => c.type)).toEqual([
            'text',
            'categorical',
            'categorical',
            'date',
            'categorical',
            'numeric',
            'numeric',
        ]);
        expect(analysis.schema[6].defaultAggregation).toBe('avg');
    });

    it('skips blanks instead of counting them as zero', () => {
        expect(summarize(rows, analysis.schema[5])).toEqual({ min: -5, max: 30, sum: 35, mean: 35 / 3, count: 3 });
    });

    it('aggregates by group and by month', () => {
        const average = chart('bar', { groupByColumn: 'Region', valueColumns: ['Sales'], aggregation: 'avg' });
        expect(average.data).toEqual([
            { label: 'S', v0: 12.5 },
            { label: 'N', v0: 10 },
        ]);
        const monthly = chart('line', {
            groupByColumn: 'Date',
            valueColumns: ['Sales'],
            aggregation: 'sum',
            dateGroup: 'monthly',
        });
        expect(monthly.data).toEqual([
            { label: 'Jan 2024', v0: -5 },
            { label: 'Feb 2024', v0: 10 },
            { label: 'Mar 2024', v0: 30 },
        ]);
        expect(monthly.insight).toMatch(/-5 in Jan 2024, 30 in Mar 2024, up\./);
    });

    it('turns a pie with negative values into a bar chart', () => {
        const pie = chart('pie', { groupByColumn: 'Date', valueColumns: ['Sales'], aggregation: 'sum' });
        expect(pie.type).toBe('bar');
        expect(pie.allowedTypes).not.toContain('pie');
    });

    it('filters before aggregating and builds every recommendation', () => {
        const filtered = chart('bar', {
            groupByColumn: 'Region',
            valueColumns: ['Region'],
            aggregation: 'count',
            filters: [{ column: 'Date', operator: 'greater_than', value: '2024-01-15' }],
        });
        expect(filtered.data).toEqual([
            { label: 'N', v0: 1 },
            { label: 'S', v0: 1 },
        ]);
        expect(recommendCharts(analysis).every((spec) => buildChart(spec, analysis))).toBe(true);
    });
});
