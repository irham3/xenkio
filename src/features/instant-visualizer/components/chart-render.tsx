'use client';

import {
    Bar,
    BarChart,
    LineChart,
    Line,
    AreaChart,
    Area,
    PieChart,
    Pie,
    ScatterChart,
    Scatter,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from 'recharts';
import { formatNumber } from '../lib/data-analyzer';
import type { ChartConfig } from '../types';
import { MAX_PIE_SLICES, OTHERS_COLOR, CHART_COLORS } from '../constants';

// ─── Format Utilities ──────────────────────────────────────
function formatAxisTick(value: unknown): string {
    if (typeof value === 'number') return formatNumber(value);
    const s = String(value);
    return s.length > 12 ? `${s.slice(0, 12)}…` : s;
}

// ─── Custom Tooltip ────────────────────────────────────────
interface TooltipPayloadEntry {
    name: string;
    value: number | null;
    color: string;
}

function CustomTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: TooltipPayloadEntry[];
    label?: string;
}): React.ReactElement | null {
    if (!active || !payload || payload.length === 0) return null;
    return (
        <div className="bg-surface border border-gray-200 rounded-lg shadow-soft px-3 py-2 text-sm">
            <p className="font-medium text-ink mb-1">{label}</p>
            {payload.map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-gray-600">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                    <span>{entry.name}:</span>
                    <span className="font-semibold text-ink">
                        {entry.value === null ? 'No data' : formatNumber(entry.value)}
                    </span>
                </div>
            ))}
        </div>
    );
}

export function renderChart(config: ChartConfig): React.ReactElement {
    const { type, xKey, series, data } = config;

    if (type === 'pie') {
        const valueKey = series[0].key;
        const sorted = [...data]
            .filter((row) => Number(row[valueKey]) > 0)
            .sort((a, b) => Number(b[valueKey]) - Number(a[valueKey]));
        const isFolded = sorted.length > MAX_PIE_SLICES;
        const slices = isFolded
            ? [
                  ...sorted.slice(0, MAX_PIE_SLICES - 1),
                  {
                      [xKey]: 'Others',
                      [valueKey]: sorted.slice(MAX_PIE_SLICES - 1).reduce((sum, row) => sum + Number(row[valueKey]), 0),
                  },
              ]
            : sorted;

        return (
            <PieChart>
                <Pie
                    data={slices}
                    dataKey={valueKey}
                    nameKey={xKey}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={45}
                    paddingAngle={2}
                    label={({ name, percent }: { name?: string | number; percent?: number }) =>
                        `${String(name || '').length > 10 ? String(name || '').slice(0, 10) + '…' : name || ''} ${((percent || 0) * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                    style={{ fontSize: 11 }}
                >
                    {slices.map((_, i) => (
                        <Cell
                            key={i}
                            fill={
                                isFolded && i === slices.length - 1
                                    ? OTHERS_COLOR
                                    : CHART_COLORS[i % CHART_COLORS.length]
                            }
                        />
                    ))}
                </Pie>
                <Tooltip formatter={(value) => formatNumber(Number(value))} />
            </PieChart>
        );
    }

    const commonProps = {
        data,
        margin: { top: 8, right: 16, left: 0, bottom: 0 },
    };
    const tick = { fontSize: 11, fill: '#71717A' };

    if (type === 'scatter') {
        return (
            <ScatterChart {...commonProps}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis
                    type="number"
                    dataKey={xKey}
                    name={config.xName}
                    domain={['auto', 'auto']}
                    tick={tick}
                    tickFormatter={formatAxisTick}
                    axisLine={{ stroke: '#E4E4E7' }}
                    tickLine={false}
                />
                <YAxis
                    type="number"
                    dataKey={series[0].key}
                    name={series[0].name}
                    domain={['auto', 'auto']}
                    tick={tick}
                    tickFormatter={formatAxisTick}
                    axisLine={false}
                    tickLine={false}
                    width={50}
                />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(value) => formatNumber(Number(value))} />
                <Scatter data={data} fill={CHART_COLORS[0]} fillOpacity={0.75} />
            </ScatterChart>
        );
    }

    const axes = (
        <>
            <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" vertical={false} />
            <XAxis
                dataKey={xKey}
                tick={tick}
                tickFormatter={formatAxisTick}
                axisLine={{ stroke: '#E4E4E7' }}
                tickLine={false}
            />
            <YAxis tick={tick} tickFormatter={formatAxisTick} axisLine={false} tickLine={false} width={50} />
            <Tooltip content={<CustomTooltip />} />
            {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        </>
    );

    if (type === 'line') {
        return (
            <LineChart {...commonProps}>
                {axes}
                {series.map((s, i) => (
                    <Line
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.name}
                        stroke={CHART_COLORS[i % CHART_COLORS.length]}
                        strokeWidth={2}
                        dot={data.length < 50 ? { r: 4, fill: '#fff', strokeWidth: 2 } : false}
                        activeDot={{ r: 5 }}
                    />
                ))}
            </LineChart>
        );
    }

    if (type === 'area') {
        return (
            <AreaChart {...commonProps}>
                {axes}
                {series.map((s, i) => (
                    <Area
                        key={s.key}
                        type="monotone"
                        dataKey={s.key}
                        name={s.name}
                        stroke={CHART_COLORS[i % CHART_COLORS.length]}
                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                        fillOpacity={0.15}
                        strokeWidth={2}
                    />
                ))}
            </AreaChart>
        );
    }

    // bar (default)
    return (
        <BarChart {...commonProps}>
            {axes}
            {series.map((s, i) => (
                <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.name}
                    fill={CHART_COLORS[i % CHART_COLORS.length]}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={48}
                />
            ))}
        </BarChart>
    );
}
