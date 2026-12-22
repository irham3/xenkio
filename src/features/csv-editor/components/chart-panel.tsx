'use client';

import { useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell as PieCell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { EmptyState } from '@/components/shared';
import { CATEGORY_COLORS } from '@/components/icons/ki';
import type { Engine } from '../lib/engine';
import { isMeasure, isNumeric, isTemporal } from '../lib/operations';
import { ident } from '../lib/sql-text';
import type { TableInfo } from '../lib/studio';
import { SelectField } from './table-bar';

type ChartType = 'bar' | 'line' | 'scatter' | 'pie';
type Aggregate = 'count' | 'sum' | 'avg' | 'min' | 'max';

const LIMITS: Record<ChartType, number> = { bar: 30, line: 2000, pie: 8, scatter: 2000 };
const ACCENT = 'var(--color-brand)';
// Pie slices need several hues; the site's own category colours, the largest slice in the accent.
const SLICES = [ACCENT, ...Object.values(CATEGORY_COLORS)];
const tick = { fontSize: 12, fill: 'var(--color-gray-600)' };

interface Point {
    label: string;
    value: number;
    y?: number;
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const short = (value: number) => compact.format(value);

/** Bar, line, scatter or pie chart of one table, grouped and summed in DuckDB so it works on any size. */
export function ChartPanel({ engine, table, version }: { engine: Engine; table: TableInfo; version: number }) {
    const numbers = table.columns.filter(isNumeric);
    const [type, setType] = useState<ChartType>('bar');
    const [xChoice, setX] = useState('');
    const [yChoice, setY] = useState('');
    const [aggregate, setAggregate] = useState<Aggregate>(numbers.length > 0 ? 'sum' : 'count');
    const [result, setResult] = useState<{ key: string; points: Point[]; error: string }>({
        key: '',
        points: [],
        error: '',
    });

    // A choice that no longer fits the table (a column was renamed, or a number is needed) falls back.
    const xOptions = type === 'scatter' ? numbers : table.columns;
    const x = xOptions.some((column) => column.name === xChoice)
        ? xChoice
        : ((type === 'scatter' ? undefined : table.columns.find((column) => !isNumeric(column))?.name) ??
          xOptions[0]?.name ??
          '');
    const y = numbers.some((column) => column.name === yChoice)
        ? yChoice
        : (numbers.find((column) => column.name !== x && isMeasure(column))?.name ??
          numbers.find((column) => column.name !== x)?.name ??
          numbers[0]?.name ??
          '');

    const sql = (() => {
        if (!x) return null;
        const from = ident(table.name);
        if (type === 'scatter') {
            if (!y) return null;
            return `SELECT CAST(${ident(x)} AS DOUBLE) AS v, CAST(${ident(y)} AS DOUBLE) AS y FROM (SELECT * FROM ${from} WHERE ${ident(x)} IS NOT NULL AND ${ident(y)} IS NOT NULL) USING SAMPLE reservoir(${LIMITS.scatter} ROWS) REPEATABLE (7)`;
        }
        const measure = aggregate === 'count' || !y ? 'count(*)' : `${aggregate}(${ident(y)})`;
        const column = table.columns.find((entry) => entry.name === x);
        // Times are charted per day, so they are grouped and ordered by the day label.
        const byDay = column !== undefined && isTemporal(column);
        const group = byDay ? '1' : ident(x);
        const order = type === 'line' ? group : 'value DESC';
        const label = byDay ? `strftime(${ident(x)}, '%Y-%m-%d')` : `CAST(${ident(x)} AS VARCHAR)`;
        return `SELECT ${label} AS label, ${measure}::DOUBLE AS value FROM ${from} WHERE ${ident(x)} IS NOT NULL GROUP BY ${group} ORDER BY ${order} LIMIT ${LIMITS[type]}`;
    })();

    const resultKey = `${sql}|${version}`;
    useEffect(() => {
        if (!sql) return;
        let cancelled = false;
        engine
            .rows<{ label?: string; v?: number; value?: number; y?: number }>(sql)
            .then((rows) => {
                if (cancelled) return;
                const points = rows.map((row) =>
                    type === 'scatter'
                        ? { label: String(row.v), value: Number(row.v), y: Number(row.y) }
                        : { label: row.label ?? '', value: Number(row.value) },
                );
                setResult({ key: `${sql}|${version}`, points, error: '' });
            })
            .catch((reason: unknown) => {
                if (cancelled) return;
                const error = reason instanceof Error ? reason.message.split('\n')[0] : String(reason);
                setResult({ key: `${sql}|${version}`, points: [], error });
            });
        return () => {
            cancelled = true;
        };
    }, [engine, sql, type, version]);
    // Until a new result arrives the last chart stays; a chart of another type would not fit its data.
    const fresh = result.key === resultKey;
    const points = sql && (fresh || result.key.startsWith(`${sql}|`)) ? result.points : [];
    const error = fresh ? result.error : '';

    const yLabel = type === 'scatter' ? y : aggregate === 'count' || !y ? 'Rows' : `${aggregate} of ${y}`;
    const capped = points.length === LIMITS[type];
    const title =
        type === 'scatter'
            ? `${y} against ${x}${capped ? `, sample of ${LIMITS.scatter}` : ''}`
            : `${yLabel} by ${x}${
                  type === 'line' ? (capped ? `, first ${LIMITS.line} points` : '') : `, top ${LIMITS[type]}`
              }`;

    return (
        <div className="grid gap-6 min-[54rem]:grid-cols-[16rem_1fr]">
            <div className="space-y-4">
                <SelectField
                    label="Chart"
                    value={type}
                    onChange={(value) => setType(value as ChartType)}
                    options={[
                        ['bar', 'Bar'],
                        ['line', 'Line'],
                        ['scatter', 'Scatter'],
                        ['pie', 'Pie'],
                    ]}
                />
                <SelectField
                    label={type === 'scatter' ? 'X axis (number)' : 'Group by'}
                    value={x}
                    onChange={setX}
                    options={xOptions.map((column) => [column.name, column.name])}
                />
                {type !== 'scatter' && (
                    <SelectField
                        label="Measure"
                        value={aggregate}
                        onChange={(value) => setAggregate(value as Aggregate)}
                        options={[
                            ['count', 'Count rows'],
                            ...(numbers.length > 0
                                ? ([
                                      ['sum', 'Sum'],
                                      ['avg', 'Average'],
                                      ['min', 'Minimum'],
                                      ['max', 'Maximum'],
                                  ] as [string, string][])
                                : []),
                        ]}
                    />
                )}
                {(type === 'scatter' || aggregate !== 'count') && numbers.length > 0 && (
                    <SelectField
                        label={type === 'scatter' ? 'Y axis (number)' : 'Of column'}
                        value={y}
                        onChange={setY}
                        options={numbers.map((column) => [column.name, column.name])}
                    />
                )}
                {type === 'scatter' && (
                    <p className="text-gray-600">
                        Shows a random sample of <span className="font-mono">{LIMITS.scatter.toLocaleString()}</span>{' '}
                        rows.
                    </p>
                )}
            </div>

            <figure className="min-w-0 space-y-3">
                <figcaption className="font-medium text-ink">{title}</figcaption>
                {error ? (
                    <EmptyState>{error}</EmptyState>
                ) : points.length === 0 ? (
                    <EmptyState>
                        {type === 'scatter' && numbers.length < 2
                            ? 'A scatter chart needs two number columns.'
                            : 'Nothing to chart yet.'}
                    </EmptyState>
                ) : (
                    <div className="h-80 w-full" role="img" aria-label={`${title}. The values are in the table below.`}>
                        <ResponsiveContainer width="100%" height="100%">
                            {type === 'bar' ? (
                                <BarChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                                    <CartesianGrid stroke="var(--color-gray-200)" vertical={false} />
                                    <XAxis
                                        dataKey="label"
                                        tick={tick}
                                        tickLine={false}
                                        axisLine={{ stroke: 'var(--color-gray-200)' }}
                                        interval="preserveStartEnd"
                                    />
                                    <YAxis
                                        tick={tick}
                                        tickFormatter={short}
                                        tickLine={false}
                                        axisLine={false}
                                        width={56}
                                    />
                                    <Tooltip cursor={{ fill: 'var(--color-washi-deep)' }} contentStyle={tooltipStyle} />
                                    <Bar
                                        dataKey="value"
                                        name={yLabel}
                                        fill={ACCENT}
                                        radius={[3, 3, 0, 0]}
                                        isAnimationActive={false}
                                    />
                                </BarChart>
                            ) : type === 'line' ? (
                                <LineChart data={points} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                                    <CartesianGrid stroke="var(--color-gray-200)" vertical={false} />
                                    <XAxis
                                        dataKey="label"
                                        tick={tick}
                                        tickLine={false}
                                        axisLine={{ stroke: 'var(--color-gray-200)' }}
                                        minTickGap={24}
                                    />
                                    <YAxis
                                        tick={tick}
                                        tickFormatter={short}
                                        tickLine={false}
                                        axisLine={false}
                                        width={56}
                                    />
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Line
                                        dataKey="value"
                                        name={yLabel}
                                        stroke={ACCENT}
                                        strokeWidth={2}
                                        dot={false}
                                        isAnimationActive={false}
                                    />
                                </LineChart>
                            ) : type === 'scatter' ? (
                                <ScatterChart margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                                    <CartesianGrid stroke="var(--color-gray-200)" />
                                    <XAxis
                                        type="number"
                                        dataKey="value"
                                        name={x}
                                        tick={tick}
                                        tickFormatter={short}
                                        domain={['auto', 'auto']}
                                    />
                                    <YAxis
                                        type="number"
                                        dataKey="y"
                                        name={y}
                                        tick={tick}
                                        tickFormatter={short}
                                        domain={['auto', 'auto']}
                                        width={56}
                                    />
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Scatter data={points} fill={ACCENT} fillOpacity={0.6} isAnimationActive={false} />
                                </ScatterChart>
                            ) : (
                                <PieChart>
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Pie
                                        data={points}
                                        dataKey="value"
                                        nameKey="label"
                                        innerRadius="45%"
                                        outerRadius="80%"
                                        stroke="var(--color-surface)"
                                        isAnimationActive={false}
                                    >
                                        {points.map((point, index) => (
                                            <PieCell key={point.label} fill={SLICES[index % SLICES.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            )}
                        </ResponsiveContainer>
                    </div>
                )}
                {points.length > 0 && (
                    <details>
                        <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-primary-800">
                            Chart data
                        </summary>
                        <div className="max-h-64 overflow-auto">
                            <table className="w-full text-[0.9375rem]">
                                <thead>
                                    <tr className="border-b border-gray-200 text-left">
                                        <th scope="col" className="py-2 pr-4 font-medium text-ink">
                                            {x}
                                        </th>
                                        <th scope="col" className="py-2 text-right font-medium text-ink">
                                            {yLabel}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {points.slice(0, 200).map((point, index) => (
                                        <tr key={index} className="border-b border-dashed border-gray-200">
                                            <td className="py-1.5 pr-4 text-ink">{point.label}</td>
                                            <td className="py-1.5 text-right font-mono tabular-nums text-ink">
                                                {(type === 'scatter' ? point.y : point.value)?.toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </details>
                )}
            </figure>
        </div>
    );
}

const tooltipStyle = {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-gray-200)',
    borderRadius: 8,
    color: 'var(--color-ink)',
    fontSize: 13,
};
