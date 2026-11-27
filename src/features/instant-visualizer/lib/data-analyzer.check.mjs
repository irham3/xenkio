import assert from 'node:assert/strict';
import { parseNumber, detectDecimal, parseDate, analyzeDataset, buildChart, recommendCharts, summarize } from './data-analyzer.ts';

assert.equal(parseNumber('1,234', '.'), 1234);
assert.equal(parseNumber('1.234,56', ','), 1234.56);
assert.equal(parseNumber('-Rp 1.500.000', ','), -1500000);
assert.equal(parseNumber('($1,234.50)'), -1234.5);
assert.equal(parseNumber('45%'), 45);
assert.equal(parseNumber('1,00,000'), 100000);
for (const bad of ['1,2,3', '0x1F', '12 apples', '2024-01-15', '', 'Infinity']) assert.ok(Number.isNaN(parseNumber(bad)), bad);
assert.equal(detectDecimal(['1.500', '2,5']), ',');
assert.equal(detectDecimal(['1,234', '12.5']), '.');
assert.equal(detectDecimal(['1.500']), null);

assert.equal(parseDate('2024-01-15'), Date.UTC(2024, 0, 15));
assert.equal(parseDate('03/04/2024'), Date.UTC(2024, 3, 3));
assert.equal(parseDate('03/04/2024', false), Date.UTC(2024, 2, 4));
assert.equal(parseDate('15 Agustus 2024'), Date.UTC(2024, 7, 15));
assert.equal(parseDate('31/02/2024'), null);
assert.equal(parseDate('Product 1'), null);

const headers = ['Customer ID', 'Zip', 'Year', 'Date', 'Region', 'Sales', 'Unit Price'];
const rows = [
    ['101', '00501', '2023', '2024-02-01', 'N', '10', '4'],
    ['102', '00501', '2023', '2024-01-01', 'N', '', '6'],
    ['103', '10001', '2024', '2024-01-01', 'S', '-5', '8'],
    ['104', '10001', '2024', '2024-03-01', 'S', '30', '2'],
].map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i]])));
const analysis = analyzeDataset(headers, rows);
// IDs, zip codes and years are never summed
assert.deepEqual(analysis.schema.map((c) => c.type), ['text', 'categorical', 'categorical', 'date', 'categorical', 'numeric', 'numeric']);
assert.equal(analysis.schema[6].defaultAggregation, 'avg');
// blanks are skipped, not counted as zero
assert.deepEqual(summarize(rows, analysis.schema[5]), { min: -5, max: 30, sum: 35, mean: 35 / 3, count: 3 });

const spec = (type, pivot) => ({ id: 'c', type, pivot });
const average = buildChart(spec('bar', { groupByColumn: 'Region', valueColumns: ['Sales'], aggregation: 'avg' }), analysis);
assert.deepEqual(average.data, [{ label: 'S', v0: 12.5 }, { label: 'N', v0: 10 }]);

const monthly = buildChart(spec('line', { groupByColumn: 'Date', valueColumns: ['Sales'], aggregation: 'sum', dateGroup: 'monthly' }), analysis);
assert.deepEqual(monthly.data, [{ label: 'Jan 2024', v0: -5 }, { label: 'Feb 2024', v0: 10 }, { label: 'Mar 2024', v0: 30 }]);
assert.match(monthly.insight, /-5 in Jan 2024, 30 in Mar 2024, up\./);

// negative values cannot become a pie
const pie = buildChart(spec('pie', { groupByColumn: 'Date', valueColumns: ['Sales'], aggregation: 'sum' }), analysis);
assert.equal(pie.type, 'bar');
assert.ok(!pie.allowedTypes.includes('pie'));

const filtered = buildChart(spec('bar', { groupByColumn: 'Region', valueColumns: ['Region'], aggregation: 'count', filters: [{ column: 'Date', operator: 'greater_than', value: '2024-01-15' }] }), analysis);
assert.deepEqual(filtered.data, [{ label: 'N', v0: 1 }, { label: 'S', v0: 1 }]);

assert.ok(recommendCharts(analysis).every((chart) => buildChart(chart, analysis)));
console.log('data-analyzer ok');
