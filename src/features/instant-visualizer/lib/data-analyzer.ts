// Type detection and aggregation. Keep free of runtime imports so data-analyzer.check.mjs can load it directly.
import type {
    AggregationType,
    ChartConfig,
    ChartPoint,
    ChartSpec,
    ChartType,
    ColumnOverride,
    ColumnSchema,
    ColumnType,
    DatasetAnalysis,
    DateGroupType,
    DecimalSeparator,
    FilterCondition,
    NumberFormat,
    NumericStats,
    PivotConfig,
} from '../types';

type Row = Record<string, string>;

const MAX_CATEGORY_GROUPS = 30;
const MAX_ORDERED_GROUPS = 500;
const MAX_SCATTER_POINTS = 1000;

// ─── Numbers ───────────────────────────────────────────────
const CURRENCY = /^(?:\p{Sc}|Rp\.?|RM|USD|EUR|GBP|IDR|SGD|JPY|CHF)\s*|\s*(?:\p{Sc}|USD|EUR|GBP|IDR|SGD|JPY|CHF)$/iu;

function numberPattern(decimal: DecimalSeparator): RegExp {
    const group = `[${decimal === '.' ? ',' : '.'} \\u00a0\\u202f'’]`;
    const point = decimal === '.' ? '\\.' : ',';
    const integer = `(?:\\d{1,3}(?:${group}\\d{3})+|\\d{1,2}(?:${group}\\d{2})+${group}\\d{3}|\\d+)`;
    return new RegExp(`^(?:${integer}(?:${point}\\d*)?|${point}\\d+)(?:[eE][+-]?\\d+)?$`);
}

const NUMBER_PATTERNS: Record<DecimalSeparator, RegExp> = { '.': numberPattern('.'), ',': numberPattern(',') };

/** Reads amounts such as "1.234,56", "$1,234.56", "(300)" or "45%" (as 45). Anything else is NaN. */
export function parseNumber(value: string | undefined, decimal: DecimalSeparator = '.'): number {
    let text = (value ?? '').trim().replace(/−/g, '-');
    let sign = 1;
    if (/^\(.+\)$/.test(text)) {
        sign = -1;
        text = text.slice(1, -1).trim();
    }
    const takeSign = () => {
        const match = /^[+-]\s*/.exec(text);
        if (!match) return;
        if (match[0].startsWith('-')) sign = -sign;
        text = text.slice(match[0].length);
    };
    takeSign();
    text = text.replace(/\s*%$/, '').replace(CURRENCY, '');
    takeSign();

    if (!NUMBER_PATTERNS[decimal].test(text)) return NaN;
    const plain = text.replace(decimal === '.' ? /[,   '’]/g : /[.   '’]/g, '').replace(',', '.');
    return sign * Number(plain);
}

/** Which separator the values prove to be the decimal one; null when every value is ambiguous (like "1.500"). */
export function detectDecimal(values: string[]): DecimalSeparator | null {
    const votes: Record<DecimalSeparator, number> = { '.': 0, ',': 0 };
    for (const value of values) {
        if (Number.isNaN(parseNumber(value, '.')) && Number.isNaN(parseNumber(value, ','))) continue;
        const digits = value.replace(/[^\d.,]/g, '');
        const dot = digits.lastIndexOf('.');
        const comma = digits.lastIndexOf(',');
        if (dot >= 0 && comma >= 0) {
            votes[dot > comma ? '.' : ',']++;
            continue;
        }
        if (dot < 0 && comma < 0) continue;
        const separator: DecimalSeparator = dot >= 0 ? '.' : ',';
        const parts = digits.split(separator);
        if (parts.length > 2) votes[separator === '.' ? ',' : '.']++;
        else if (parts[1].length !== 3 || parts[0] === '0' || parts[0] === '' || parts[0].length > 3)
            votes[separator]++;
    }
    if (votes['.'] === votes[',']) return null;
    return votes['.'] > votes[','] ? '.' : ',';
}

export function formatNumber(n: number): string {
    const size = Math.abs(n);
    if (size >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
    if (size >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (size >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toLocaleString('en-US', size >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 });
}

// ─── Dates ─────────────────────────────────────────────────
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// English and Indonesian month names
const MONTH_WORDS = [
    /^jan(uary|uari)?$/,
    /^feb(ruary|ruari)?$/,
    /^mar(ch|et)?$/,
    /^apr(il)?$/,
    /^(may|mei)$/,
    /^jun[ei]?$/,
    /^jul[yi]?$/,
    /^(aug(ust)?|agu(stus)?|agt)$/,
    /^sep(t|tember)?$/,
    /^o[ck]t(ober)?$/,
    /^nov(ember)?$/,
    /^de[cs](ember)?$/,
];

const monthFromWord = (word: string) => MONTH_WORDS.findIndex((pattern) => pattern.test(word.toLowerCase())) + 1;
const fullYear = (text: string) =>
    text.length === 2 ? Number(text) + (Number(text) < 70 ? 2000 : 1900) : Number(text);

function toTimestamp(year: number, month: number, day: number, hour = 0, minute = 0): number | null {
    if (year < 1000 || month < 1 || month > 12 || day < 1 || hour > 23 || minute > 59) return null;
    const time = Date.UTC(year, month - 1, day, hour, minute);
    return new Date(time).getUTCDate() === day ? time : null;
}

/** Wall-clock time as a UTC timestamp, so the viewer's time zone never shifts a date. */
export function parseDate(value: string | undefined, dayFirst = true): number | null {
    const text = (value ?? '').trim();
    const timeMatch = /[ T](\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*([ap]m)?\s*(?:Z|[+-]\d{2}:?\d{2})?$/i.exec(text);
    const date = timeMatch ? text.slice(0, timeMatch.index) : text;
    const meridiem = timeMatch?.[3]?.toLowerCase();
    const hour = timeMatch
        ? meridiem
            ? (Number(timeMatch[1]) % 12) + (meridiem === 'pm' ? 12 : 0)
            : Number(timeMatch[1])
        : 0;
    const at = (year: number, month: number, day: number) =>
        toTimestamp(year, month, day, hour, Number(timeMatch?.[2] ?? 0));

    let m = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(date);
    if (m) return at(Number(m[1]), Number(m[3]), Number(m[4]));
    m = /^(\d{4})-(\d{2})$/.exec(date);
    if (m) return at(Number(m[1]), Number(m[2]), 1);
    m = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/.exec(date);
    if (m) {
        const [first, second] = [Number(m[1]), Number(m[3])];
        return at(fullYear(m[4]), dayFirst ? second : first, dayFirst ? first : second);
    }
    m = /^(\d{1,2})[ -]([a-z]+)\.?[ ,-]+(\d{4}|\d{2})$/i.exec(date);
    if (m) return at(fullYear(m[3]), monthFromWord(m[2]), Number(m[1]));
    m = /^([a-z]+)\.? (\d{1,2}),? (\d{4})$/i.exec(date);
    if (m) return at(Number(m[3]), monthFromWord(m[1]), Number(m[2]));
    m = /^([a-z]+)[ -](\d{4})$/i.exec(date);
    if (m) return at(Number(m[2]), monthFromWord(m[1]), 1);
    return null;
}

export function detectDayFirst(values: string[]): boolean {
    let monthFirst = false;
    for (const value of values) {
        const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(value.trim());
        if (!m) continue;
        if (Number(m[1]) > 12) return true;
        if (Number(m[2]) > 12) monthFirst = true;
    }
    return !monthFirst;
}

function dateBucket(time: number, group: DateGroupType): { order: number; label: string } {
    const date = new Date(time);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    if (group === 'yearly') return { order: Date.UTC(year, 0), label: String(year) };
    if (group === 'monthly') return { order: Date.UTC(year, month), label: `${MONTH_NAMES[month]} ${year}` };
    if (group === 'daily') return { order: Date.UTC(year, month, day), label: `${day} ${MONTH_NAMES[month]} ${year}` };
    // ISO 8601 week: it belongs to the year that holds its Thursday.
    const weekday = (date.getUTCDay() + 6) % 7;
    const thursday = new Date(Date.UTC(year, month, day - weekday + 3));
    const weekYear = thursday.getUTCFullYear();
    const week = Math.floor((thursday.getTime() - Date.UTC(weekYear, 0, 1)) / 604_800_000) + 1;
    return { order: Date.UTC(year, month, day - weekday), label: `${weekYear}-W${String(week).padStart(2, '0')}` };
}

// ─── Schema Detection ──────────────────────────────────────
const ID_WORDS = new Set([
    'id',
    'nik',
    'nip',
    'nisn',
    'npwp',
    'kode',
    'code',
    'zip',
    'zipcode',
    'postal',
    'postcode',
    'phone',
    'telepon',
    'telp',
    'hp',
    'sku',
    'barcode',
    'ean',
    'isbn',
    'uuid',
]);
const AVERAGE_WORDS = new Set([
    'price',
    'harga',
    'rate',
    'rating',
    'score',
    'age',
    'umur',
    'usia',
    'percent',
    'percentage',
    'persen',
    'ratio',
    'avg',
    'average',
    'rata',
    'temperature',
    'suhu',
    'latitude',
    'longitude',
]);

const nameWords = (name: string) =>
    name
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .split(/[^\p{L}]+/u)
        .filter(Boolean);

function isIdentifierName(name: string): boolean {
    const words = nameWords(name);
    const last = words.at(-1) ?? '';
    return (
        words[0] === 'no' ||
        words[0] === 'nomor' ||
        ID_WORDS.has(last) ||
        (last === 'number' && ID_WORDS.has(words.at(-2) ?? ''))
    );
}

function detectColumnType(name: string, values: string[], decimal: DecimalSeparator, dayFirst: boolean): ColumnType {
    if (values.length === 0) return 'text';
    const mostly = (test: (value: string) => boolean) => values.filter(test).length / values.length >= 0.8;

    if (mostly((v) => parseDate(v, dayFirst) !== null)) return 'date';
    if (mostly((v) => !Number.isNaN(parseNumber(v, decimal)))) {
        const words = nameWords(name);
        const isYear =
            words.some((w) => w === 'year' || w === 'tahun' || w === 'thn') &&
            values.every((v) => /^(1[89]|2[01])\d\d$/.test(v));
        if (isYear) return 'categorical';
        // Leading zeros, phone numbers and very long digit strings are labels, not quantities.
        const isIdentifier = isIdentifierName(name) || values.some((v) => /^(0\d+|\+\d{8,}|\d{16,})$/.test(v));
        if (!isIdentifier) return 'numeric';
    }
    const unique = new Set(values.map((v) => v.toLowerCase())).size;
    return unique <= 20 && unique <= values.length * 0.5 ? 'categorical' : 'text';
}

export function analyzeDataset(
    headers: string[],
    rows: Row[],
    overrides: Record<string, ColumnOverride> = {},
    numberFormat: NumberFormat = 'auto',
): DatasetAnalysis {
    const columns = headers.map((name) => {
        const values = rows.map((row) => (row[name] ?? '').trim()).filter(Boolean);
        return { name, values, decimal: detectDecimal(values) };
    });
    // Ambiguous columns follow what the rest of the file proves.
    const proven = columns.map((column) => column.decimal);
    const fileDecimal = proven.filter((d) => d === ',').length > proven.filter((d) => d === '.').length ? ',' : '.';

    const schema = columns.map(({ name, values, decimal: detected }): ColumnSchema => {
        const decimal = numberFormat === 'auto' ? (detected ?? fileDecimal) : numberFormat;
        const dayFirst = detectDayFirst(values);
        const isAverage =
            nameWords(name).some((w) => AVERAGE_WORDS.has(w)) ||
            name.includes('%') ||
            values.every((v) => v.endsWith('%'));
        return {
            name,
            type: overrides[name]?.type ?? detectColumnType(name, values, decimal, dayFirst),
            uniqueCount: new Set(values.map((v) => v.toLowerCase())).size,
            nullCount: rows.length - values.length,
            decimal,
            dayFirst,
            defaultAggregation: isAverage ? 'avg' : 'sum',
            hidden: overrides[name]?.hidden ?? false,
        };
    });

    return { rows, schema };
}

// ─── Aggregation ───────────────────────────────────────────
export function summarize(rows: Row[], column: ColumnSchema): NumericStats | null {
    let count = 0;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    // A loop, because Math.min(...values) overflows the stack on large files.
    for (const row of rows) {
        const value = parseNumber(row[column.name], column.decimal);
        if (Number.isNaN(value)) continue;
        count++;
        sum += value;
        if (value < min) min = value;
        if (value > max) max = value;
    }
    return count === 0 ? null : { min, max, sum, mean: sum / count, count };
}

function matchesFilter(row: Row, filter: FilterCondition, column: ColumnSchema): boolean {
    const cell = (row[filter.column] ?? '').trim().toLowerCase();
    const wanted = filter.value.trim().toLowerCase();
    const comparable = (text: string) =>
        column.type === 'date' ? (parseDate(text, column.dayFirst) ?? NaN) : parseNumber(text, column.decimal);
    const same = cell === wanted || comparable(cell) === comparable(wanted);
    switch (filter.operator) {
        case 'equals':
            return same;
        case 'not_equals':
            return !same;
        case 'contains':
            return cell.includes(wanted);
        case 'greater_than':
            return comparable(cell) > comparable(wanted);
        case 'less_than':
            return comparable(cell) < comparable(wanted);
    }
}

function applyFilters(rows: Row[], filters: FilterCondition[], schema: ColumnSchema[]): Row[] {
    return rows.filter((row) =>
        filters.every((filter) => {
            const column = schema.find((c) => c.name === filter.column);
            return !column || matchesFilter(row, filter, column);
        }),
    );
}

type Group = { label: string; order: number; values: (number | null)[] };

/** One entry per group, in order of first appearance. A group without any number yields null, not zero. */
export function aggregateData(analysis: DatasetAnalysis, pivot: PivotConfig): { groups: Group[]; undated: number } {
    const { schema } = analysis;
    const groupColumn = schema.find((c) => c.name === pivot.groupByColumn);
    const valueColumns = pivot.valueColumns.map((name) => schema.find((c) => c.name === name));
    const dateGroup = groupColumn?.type === 'date' ? pivot.dateGroup : undefined;
    const buckets = new Map<
        string,
        { order: number; stats: { count: number; sum: number; min: number; max: number }[] }
    >();
    let undated = 0;

    for (const row of applyFilters(analysis.rows, pivot.filters ?? [], schema)) {
        let label = (row[pivot.groupByColumn] ?? '').trim();
        if (!label) continue;
        let order = buckets.size;
        if (dateGroup && groupColumn) {
            const time = parseDate(label, groupColumn.dayFirst);
            if (time === null) {
                undated++;
                continue;
            }
            ({ label, order } = dateBucket(time, dateGroup));
        }
        let bucket = buckets.get(label);
        if (!bucket) {
            bucket = { order, stats: valueColumns.map(() => ({ count: 0, sum: 0, min: Infinity, max: -Infinity })) };
            buckets.set(label, bucket);
        }
        for (const [i, column] of valueColumns.entries()) {
            if (!column) continue;
            const cell = (row[column.name] ?? '').trim();
            // Counting works on any text; the other aggregations need a number.
            const value = pivot.aggregation === 'count' ? (cell ? 1 : NaN) : parseNumber(cell, column.decimal);
            if (Number.isNaN(value)) continue;
            const stats = bucket.stats[i];
            stats.count++;
            stats.sum += value;
            if (value < stats.min) stats.min = value;
            if (value > stats.max) stats.max = value;
        }
    }

    const resolve = (stats: { count: number; sum: number; min: number; max: number }, aggregation: AggregationType) => {
        if (aggregation === 'count') return stats.count;
        if (stats.count === 0) return null;
        if (aggregation === 'avg') return stats.sum / stats.count;
        return stats[aggregation];
    };
    const groups = Array.from(buckets, ([label, bucket]) => ({
        label,
        order: bucket.order,
        values: bucket.stats.map((stats) => resolve(stats, pivot.aggregation)),
    }));
    return { groups, undated };
}

// ─── Charts ────────────────────────────────────────────────
const AGGREGATION_TITLES: Record<AggregationType, string> = {
    sum: 'Total',
    avg: 'Average',
    count: 'Count of',
    min: 'Minimum',
    max: 'Maximum',
};

function describe(groups: Group[], name: string, pivot: PivotConfig, isDate: boolean): string | undefined {
    const known = groups.flatMap((g) => (g.values[0] === null ? [] : [{ label: g.label, value: g.values[0] }]));
    if (known.length < 2) return undefined;
    const highest = known.reduce((a, b) => (b.value > a.value ? b : a));
    const lowest = known.reduce((a, b) => (b.value < a.value ? b : a));

    if (isDate) {
        const first = known[0];
        const last = known[known.length - 1];
        const percent =
            first.value > 0 ? ` (${((Math.abs(last.value - first.value) / first.value) * 100).toFixed(1)}%)` : '';
        const direction =
            last.value === first.value ? 'unchanged' : `${last.value > first.value ? 'up' : 'down'}${percent}`;
        return `${name}: ${formatNumber(first.value)} in ${first.label}, ${formatNumber(last.value)} in ${last.label}, ${direction}. Highest in ${highest.label} (${formatNumber(highest.value)}).`;
    }

    const isAdditive = pivot.aggregation === 'sum' || pivot.aggregation === 'count';
    const total = known.reduce((sum, item) => sum + item.value, 0);
    const share =
        isAdditive && lowest.value >= 0 && total > 0
            ? `, ${((highest.value / total) * 100).toFixed(1)}% of the total`
            : '';
    return `Highest: ${highest.label} (${formatNumber(highest.value)}${share}). Lowest: ${lowest.label} (${formatNumber(lowest.value)}).`;
}

function buildScatter(spec: ChartSpec, analysis: DatasetAnalysis, x: ColumnSchema, y: ColumnSchema): ChartConfig {
    const points: ChartPoint[] = applyFilters(analysis.rows, spec.pivot.filters ?? [], analysis.schema).flatMap(
        (row) => {
            const px = parseNumber(row[x.name], x.decimal);
            const py = parseNumber(row[y.name], y.decimal);
            return Number.isNaN(px) || Number.isNaN(py) ? [] : [{ x: px, y: py }];
        },
    );
    const step = Math.ceil(points.length / MAX_SCATTER_POINTS);
    return {
        title: `${y.name} against ${x.name}`,
        type: 'scatter',
        xKey: 'x',
        xName: x.name,
        series: [{ key: 'y', name: y.name }],
        data: step > 1 ? points.filter((_, i) => i % step === 0) : points,
        allowedTypes: ['scatter'],
        note: step > 1 ? `Showing every ${step}th of ${points.length} points.` : undefined,
    };
}

/** Null when a column the chart needs is hidden or no longer fits. */
export function buildChart(spec: ChartSpec, analysis: DatasetAnalysis): ChartConfig | null {
    const { pivot } = spec;
    const visible = (name: string) => analysis.schema.find((c) => c.name === name && !c.hidden);
    const groupColumn = visible(pivot.groupByColumn);
    const valueColumns = pivot.valueColumns.map(visible);
    if (!groupColumn || valueColumns.length === 0 || valueColumns.some((c) => !c)) return null;
    if (pivot.aggregation !== 'count' && valueColumns.some((c) => c?.type !== 'numeric')) return null;

    if (spec.type === 'scatter') {
        const y = valueColumns[0];
        return y && groupColumn.type === 'numeric' ? buildScatter(spec, analysis, groupColumn, y) : null;
    }

    const { groups, undated } = aggregateData(analysis, pivot);
    const isDate = groupColumn.type === 'date' && pivot.dateGroup !== undefined;
    const isNumberOrder = !isDate && groups.every((g) => !Number.isNaN(parseNumber(g.label, groupColumn.decimal)));
    if (isDate) groups.sort((a, b) => a.order - b.order);
    else if (isNumberOrder)
        groups.sort((a, b) => parseNumber(a.label, groupColumn.decimal) - parseNumber(b.label, groupColumn.decimal));
    else groups.sort((a, b) => (b.values[0] ?? -Infinity) - (a.values[0] ?? -Infinity));

    // A pie shows parts of a whole: one series of totals or counts, nothing negative.
    const canBePie =
        valueColumns.length === 1 &&
        (pivot.aggregation === 'sum' || pivot.aggregation === 'count') &&
        groups.every((g) => (g.values[0] ?? 0) >= 0) &&
        groups.some((g) => (g.values[0] ?? 0) > 0);
    const allowedTypes: ChartType[] = canBePie ? ['bar', 'line', 'area', 'pie'] : ['bar', 'line', 'area'];
    const type = allowedTypes.includes(spec.type) ? spec.type : 'bar';

    const notes: string[] = [];
    if (spec.type === 'pie' && !canBePie)
        notes.push('Bars are shown because a pie needs one series of totals or counts without negative values.');
    if (undated > 0) notes.push(`${undated} rows without a readable date are left out.`);

    let shown = groups;
    const limit = isDate || isNumberOrder ? MAX_ORDERED_GROUPS : MAX_CATEGORY_GROUPS;
    if (type !== 'pie' && groups.length > limit) {
        shown = isDate ? groups.slice(-limit) : groups.slice(0, limit);
        notes.push(
            `Showing ${isDate ? 'the latest' : isNumberOrder ? 'the first' : 'the top'} ${limit} of ${groups.length} groups.`,
        );
    }

    const isRowCount = pivot.aggregation === 'count' && pivot.valueColumns.join() === pivot.groupByColumn;
    const subject = isRowCount ? 'Rows' : `${AGGREGATION_TITLES[pivot.aggregation]} ${pivot.valueColumns.join(', ')}`;

    return {
        title: `${subject} by ${pivot.groupByColumn}${isDate ? ` (${pivot.dateGroup})` : ''}`,
        type,
        xKey: 'label',
        xName: pivot.groupByColumn,
        series: pivot.valueColumns.map((name, i) => ({ key: `v${i}`, name: isRowCount ? 'Rows' : name })),
        data: shown.map((g) => ({
            label: g.label,
            ...Object.fromEntries(g.values.map((value, i) => [`v${i}`, value])),
        })),
        allowedTypes,
        insight: valueColumns.length === 1 ? describe(groups, subject, pivot, isDate) : undefined,
        note: notes.length > 0 ? notes.join(' ') : undefined,
    };
}

function suggestDateGroup(rows: Row[], column: ColumnSchema): DateGroupType {
    const days = new Set<number>();
    const months = new Set<string>();
    for (const row of rows) {
        const time = parseDate(row[column.name], column.dayFirst);
        if (time === null) continue;
        days.add(dateBucket(time, 'daily').order);
        months.add(dateBucket(time, 'monthly').label);
    }
    if (days.size <= 62) return 'daily';
    return months.size <= 36 ? 'monthly' : 'yearly';
}

export function recommendCharts(analysis: DatasetAnalysis): ChartSpec[] {
    const columns = analysis.schema.filter((c) => !c.hidden);
    const measures = columns.filter((c) => c.type === 'numeric');
    const date = columns.find((c) => c.type === 'date');
    const category = columns.find((c) => c.type === 'categorical');
    const label = columns
        .filter((c) => c.type === 'text' && !isIdentifierName(c.name))
        .sort((a, b) => b.uniqueCount - a.uniqueCount)[0];
    const measure = measures[0];
    const charts: Omit<ChartSpec, 'id'>[] = [];

    if (date && measure) {
        charts.push({
            type: 'line',
            pivot: {
                groupByColumn: date.name,
                valueColumns: [measure.name],
                aggregation: measure.defaultAggregation,
                dateGroup: suggestDateGroup(analysis.rows, date),
            },
        });
    }
    const dimension = category ?? label;
    if (dimension && measure) {
        charts.push({
            type: 'bar',
            pivot: {
                groupByColumn: dimension.name,
                valueColumns: [measure.name],
                aggregation: measure.defaultAggregation,
            },
        });
    }
    if (category) {
        charts.push({
            type: category.uniqueCount <= 7 ? 'pie' : 'bar',
            pivot: { groupByColumn: category.name, valueColumns: [category.name], aggregation: 'count' },
        });
    }
    if (measures.length >= 2) {
        charts.push({
            type: 'scatter',
            pivot: { groupByColumn: measures[0].name, valueColumns: [measures[1].name], aggregation: 'sum' },
        });
    }
    return charts.map((chart, i) => ({ ...chart, id: `chart-${i}` }));
}
