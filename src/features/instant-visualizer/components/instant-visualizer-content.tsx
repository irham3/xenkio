'use client';

import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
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
    ResponsiveContainer,
    Legend,
} from 'recharts';
import { ClipboardText, Trash, Table, ChartBar, TrendUp, ArrowsDownUp, FileXls, CaretDown, CaretUp, ChartLine as LineChartIcon, ChartPie as PieChartIcon, ChartLine as AreaChartIcon, Hash, Stack, WarningCircle, Gear, Plus, X, Funnel, Users, Calculator, Check, DownloadSimple, ArrowsOut, ArrowsIn, Lightbulb, FileImage, FileText, Pulse, // For Scatter
    TextT, // Column Type
    EyeSlash, // Hide Column
} from '@phosphor-icons/react/dist/ssr';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';
import { parseTable, toSpreadsheetText } from '@/features/data-verifier/lib/table';
import { usePersistentState } from '@/features/data-verifier/lib/storage';
import { FileImport, useFileImport } from '@/features/data-verifier/components/file-import';
import { analyzeDataset, buildChart, formatNumber, parseDate, parseNumber, recommendCharts, summarize } from '../lib/data-analyzer';
import { exportChartPng, toFileName } from '../lib/export-chart';
import { isVisualizerState } from '../lib/saved-state';
import type { DatasetAnalysis, ChartConfig, ChartSpec, ChartType, PivotConfig, AggregationType, ColumnSchema, FilterCondition, FilterOperator, DateGroupType, ColumnOverride, NumberFormat, VisualizerState } from '../types';

// Categorical order checked for colour-vision deficiency; assigned in order, never cycled by rank.
const CHART_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];
const OTHERS_COLOR = '#a1a1aa';
const MAX_PIE_SLICES = 7;

const STORAGE_KEY = 'xenkio_instant_visualizer_v2';
const LEGACY_KEYS = ['visualizer-raw-data', 'visualizer-charts', 'visualizer-analysis'];
const EMPTY_STATE: VisualizerState = { text: '', isOpen: false, numberFormat: 'auto', overrides: {}, charts: [] };

// ─── Constants ────────────────────────────────────
const AGG_LABELS: Record<AggregationType, string> = {
    sum: 'Total Sum',
    avg: 'Average',
    count: 'Count',
    min: 'Minimum',
    max: 'Maximum',
};

const FILTER_OPERATOR_LABELS: Record<FilterOperator, string> = {
    equals: 'Equals',
    not_equals: 'Not Equals',
    contains: 'Contains',
    greater_than: 'Greater Than',
    less_than: 'Less Than',
};

const AGGREGATIONS: AggregationType[] = ['sum', 'avg', 'count', 'min', 'max'];
const FILTER_OPERATORS: FilterOperator[] = ['equals', 'not_equals', 'contains', 'greater_than', 'less_than'];
const DATE_GROUPS: DateGroupType[] = ['daily', 'weekly', 'monthly', 'yearly'];
const BUILDER_TYPES: ChartType[] = ['bar', 'line', 'area', 'pie'];

// ─── Format Utilities ──────────────────────────────────────
function formatAxisTick(value: unknown): string {
    if (typeof value === 'number') return formatNumber(value);
    const s = String(value);
    return s.length > 12 ? `${s.slice(0, 12)}…` : s;
}

// ─── Chart Type Icon Map ───────────────────────────────────
const CHART_TYPE_ICONS: Record<ChartType, React.ComponentType<{ className?: string }>> = {
    line: LineChartIcon,
    bar: ChartBar,
    area: AreaChartIcon,
    pie: PieChartIcon,
    scatter: Pulse,
};

// ─── Custom Tooltip ────────────────────────────────────────
interface TooltipPayloadEntry {
    name: string;
    value: number | null;
    color: string;
}

function CustomTooltip({ active, payload, label }: {
    active?: boolean;
    payload?: TooltipPayloadEntry[];
    label?: string;
}): React.ReactElement | null {
    if (!active || !payload || payload.length === 0) return null;
    return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-medium px-3 py-2 text-sm">
            <p className="font-medium text-gray-800 mb-1">{label}</p>
            {payload.map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-gray-600">
                    <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                    />
                    <span>{entry.name}:</span>
                    <span className="font-semibold text-gray-900">
                        {entry.value === null ? 'No data' : formatNumber(entry.value)}
                    </span>
                </div>
            ))}
        </div>
    );
}

// ─── KPI Card ──────────────────────────────────────────────
function KpiCard({ label, value, sub, icon: Icon, color, index = 0 }: {
    label: string;
    value: string;
    sub?: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    color: string;
    index?: number;
}): React.ReactElement {
    return (
        <div 
            className="bg-white border border-gray-100 rounded-xl p-4 flex items-start gap-3 shadow-soft hover:shadow-medium transition-shadow animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both"
            style={{ animationDelay: `${index * 75}ms` }}
        >
            <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${color}14` }}
            >
                <Icon className="w-5 h-5" style={{ color }}/>
            </div>
            <div className="min-w-0">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</p>
                <p className="text-xl font-bold text-gray-900 mt-0.5 truncate">{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-0.5 truncate">{sub}</p>}
            </div>
        </div>
    );
}

// ─── Pivot Config Panel ────────────────────────────────────
function PivotConfigPanel({
    schema,
    onApply,
    onCancel,
}: {
    schema: ColumnSchema[];
    onApply: (config: PivotConfig, chartType: ChartType) => void;
    onCancel: () => void;
}): React.ReactElement {
    const numericCols = schema.filter((s) => s.type === 'numeric');
    const allCols = schema;

    const [groupBy, setGroupBy] = useState(allCols[0]?.name || '');
    const [selectedCols, setValueCols] = useState<string[]>(numericCols[0] ? [numericCols[0].name] : []);
    const [aggregation, setAggregation] = useState<AggregationType>(numericCols[0]?.defaultAggregation ?? 'count');
    const [chartType, setChartType] = useState<ChartType>('bar');
    const [filters, setFilters] = useState<FilterCondition[]>([]);
    const [showFilters, setShowFilters] = useState(false);

    const [newFilterCol, setNewFilterCol] = useState('');
    const [newFilterOp, setNewFilterOp] = useState<FilterOperator>('equals');
    const [newFilterVal, setNewFilterVal] = useState('');
    const [dateGroup, setDateGroup] = useState<DateGroupType>('daily');

    const isDateCol = allCols.find(c => c.name === groupBy)?.type === 'date';
    // Counting works on any column, every other method needs numbers.
    const valueOptions = aggregation === 'count' ? allCols : numericCols;
    const valueCols = selectedCols.filter((name) => valueOptions.some((col) => col.name === name));

    const toggleValueCol = (col: string) => {
        setValueCols(valueCols.includes(col) ? valueCols.filter((c) => c !== col) : [...valueCols, col].slice(-CHART_COLORS.length));
    };

    const addFilter = () => {
        if (!newFilterCol || !newFilterVal) return;
        setFilters([...filters, { column: newFilterCol, operator: newFilterOp, value: newFilterVal }]);
        setNewFilterCol('');
        setNewFilterVal('');
    };

    const removeFilter = (index: number) => {
        setFilters(filters.filter((_, i) => i !== index));
    };

    const handleApply = () => {
        if (!groupBy || valueCols.length === 0) return;
        onApply(
            {
                groupByColumn: groupBy,
                valueColumns: valueCols,
                aggregation,
                filters: filters.length > 0 ? filters : undefined,
                dateGroup: isDateCol ? dateGroup : undefined,
            },
            chartType,
        );
    };

    return (
        <div className="bg-white border border-gray-200 rounded-xl shadow-medium overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center gap-2">
                    <Gear className="w-4 h-4 text-primary-500"  weight="duotone"/>
                    <h3 className="text-sm font-semibold text-gray-700">Custom Chart Builder</h3>
                </div>
                <button onClick={onCancel} aria-label="Close chart builder" className="text-gray-400 hover:text-gray-600 transition-colors">
                    <X className="w-4 h-4"  weight="duotone"/>
                </button>
            </div>

            <div className="p-5 space-y-5">
                {/* Group By */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                        <Users className="w-3.5 h-3.5"  weight="duotone"/>
                        Select Category (X-Axis)
                    </label>
                    <select
                        aria-label="Category column"
                        value={groupBy}
                        onChange={(e) => setGroupBy(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 bg-white"
                    >
                        {allCols.map((col) => (
                            <option key={col.name} value={col.name}>
                                {col.name} ({col.type})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Date Grouping (Only if X-Axis is Date) */}
                {isDateCol && (
                    <div>
                        <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                            <TrendUp className="w-3.5 h-3.5"  weight="duotone"/>
                            Date Grouping
                        </label>
                        <div className="flex gap-1.5">
                            {DATE_GROUPS.map((mode) => (
                                <button
                                    key={mode}
                                    aria-pressed={dateGroup === mode}
                                    onClick={() => setDateGroup(mode)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border capitalize ${
                                        dateGroup === mode
                                            ? 'bg-primary-50 border-primary-300 text-primary-700'
                                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                    }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Value Columns */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                        <Hash className="w-3.5 h-3.5" />
                        Select Value (Y-Axis)
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {valueOptions.map((col) => {
                            const isSelected = valueCols.includes(col.name);
                            return (
                                <button
                                    key={col.name}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleValueCol(col.name)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                                        isSelected
                                            ? 'bg-primary-50 border-primary-300 text-primary-700'
                                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                    }`}
                                >
                                    {isSelected && <Check className="w-3 h-3 inline mr-1"  weight="duotone"/>}
                                    {col.name}
                                </button>
                            );
                        })}
                        {valueOptions.length === 0 && (
                            <p className="text-xs text-gray-500 italic">No numeric columns detected. Use Count, or change a column type in the data preview.</p>
                        )}
                    </div>
                </div>

                {/* Aggregation */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                        <Calculator className="w-3.5 h-3.5" />
                        Aggregation Method
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {AGGREGATIONS.map((key) => (
                            <button
                                key={key}
                                aria-pressed={aggregation === key}
                                onClick={() => setAggregation(key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                                    aggregation === key
                                        ? 'bg-primary-50 border-primary-300 text-primary-700'
                                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                }`}
                            >
                                {AGG_LABELS[key]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Chart Type */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2" title="The visual style of the chart">
                        <ChartBar className="w-3.5 h-3.5"  weight="duotone"/>
                        Chart Type
                    </label>
                    <p className="text-[10px] text-gray-400 mb-2">Select the best visualization for your data type.</p>
                    <div className="flex gap-1.5">
                        {BUILDER_TYPES.map((t) => {
                            const TypeIcon = CHART_TYPE_ICONS[t];
                            return (
                                <button
                                    key={t}
                                    aria-pressed={chartType === t}
                                    onClick={() => setChartType(t)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border capitalize ${
                                        chartType === t
                                            ? 'bg-primary-50 border-primary-300 text-primary-700'
                                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                    }`}
                                >
                                    <TypeIcon className="w-3.5 h-3.5" />
                                    {t}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Filter Toggle */}
                <div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-primary-600 transition-colors"
                    >
                        <Funnel className="w-3.5 h-3.5"  weight="duotone"/>
                        {showFilters ? 'Close Filter' : 'Filter Data'}
                        {showFilters ? <CaretUp className="w-3 h-3"  weight="duotone"/> : <CaretDown className="w-3 h-3"  weight="duotone"/>}
                    </button>

                    {showFilters && (
                        <div className="mt-3 space-y-3">
                            {/* Active Filters */}
                            {filters.length > 0 && (
                                <div className="space-y-1.5">
                                    {filters.map((f, i) => (
                                        <div key={i} className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
                                            <span className="text-xs text-gray-600">
                                                <span className="font-semibold text-gray-800">{f.column}</span>{' '}
                                                <span className="text-primary-600">{FILTER_OPERATOR_LABELS[f.operator]}</span>{' '}
                                                <span className="font-semibold text-gray-800">&quot;{f.value}&quot;</span>
                                            </span>
                                            <button
                                                aria-label={`Remove filter on ${f.column}`}
                                                onClick={() => removeFilter(i)}
                                                className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                            >
                                                <X className="w-3.5 h-3.5"  weight="duotone"/>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Add New Filter */}
                            <div className="flex flex-wrap gap-2">
                                <select
                                    aria-label="Filter column"
                                    value={newFilterCol}
                                    onChange={(e) => setNewFilterCol(e.target.value)}
                                    className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 bg-white"
                                >
                                    <option value="">Select column...</option>
                                    {allCols.map((col) => (
                                        <option key={col.name} value={col.name}>
                                            {col.name}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    aria-label="Filter condition"
                                    value={newFilterOp}
                                    onChange={(e) => setNewFilterOp(FILTER_OPERATORS.find((op) => op === e.target.value) ?? 'equals')}
                                    className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 bg-white"
                                >
                                    {FILTER_OPERATORS.map((op) => (
                                        <option key={op} value={op}>{FILTER_OPERATOR_LABELS[op]}</option>
                                    ))}
                                </select>
                                <input
                                    type="text"
                                    value={newFilterVal}
                                    onChange={(e) => setNewFilterVal(e.target.value)}
                                    aria-label="Filter value"
                                    placeholder="Filter value..."
                                    className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 w-24"
                                />
                                <button
                                    aria-label="Add filter"
                                    onClick={addFilter}
                                    disabled={!newFilterCol || !newFilterVal}
                                    className="shrink-0 flex items-center justify-center p-1.5 rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4"  weight="duotone"/>
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Apply */}
                <div className="flex gap-2 pt-2">
                    <button
                        onClick={handleApply}
                        disabled={!groupBy || valueCols.length === 0}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-soft"
                    >
                        <Check className="w-4 h-4"  weight="duotone"/>
                        Create Chart
                    </button>
                    <button
                        onClick={onCancel}
                        className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Chart Card ────────────────────────────────────────────
function ChartCard({ id, config, pivot, onTypeChange, index = 0, onRemove }: {
    id: string;
    config: ChartConfig;
    pivot: PivotConfig;
    onTypeChange: (id: string, type: ChartType) => void;
    index?: number;
    onRemove: (id: string) => void;
}): React.ReactElement {
    const [showTypeSelector, setShowTypeSelector] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const currentType = config.type;
    const chartRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isFullscreen) return;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsFullscreen(false);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isFullscreen]);

    const handleExportPNG = async () => {
        if (!chartRef.current) return;
        try {
            await exportChartPng(chartRef.current, config.title, config.series.map((s, i) => ({ name: s.name, color: CHART_COLORS[i % CHART_COLORS.length] })));
        } catch {
            toast.error('Could not export this chart as an image.');
        }
    };

    const handleExportCSV = () => {
        const keys = [config.xKey, ...config.series.map((s) => s.key)];
        const csv = toSpreadsheetText([
            [config.xName, ...config.series.map((s) => s.name)],
            ...config.data.map((row) => keys.map((k) => String(row[k] ?? ''))),
        ]);
        saveAs(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }), `${toFileName(config.title)}.csv`);
    };

    const cardContent = (
        <div 
            className={`bg-white border border-gray-100 flex flex-col transition-shadow ${isFullscreen ? 'w-full h-full rounded-none px-4 py-6' : 'rounded-xl shadow-soft hover:shadow-medium overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both'}`}
            style={!isFullscreen ? { animationDelay: `${index * 100}ms` } : {}}
            onMouseLeave={() => { setShowTypeSelector(false); setShowExportMenu(false); }}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-gray-700 truncate pr-2" title={config.title}>
                        {config.title}
                    </h3>
                    {pivot.filters && pivot.filters.length > 0 && (
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                            Filtered: {pivot.filters.map((f) => `${f.column} ${FILTER_OPERATOR_LABELS[f.operator].toLowerCase()} "${f.value}"`).join(', ')}
                        </p>
                    )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {/* Chart Type Selector */}
                    {config.allowedTypes.length > 1 && (
                        <div className="relative">
                            <button
                                onClick={() => setShowTypeSelector(!showTypeSelector)}
                                className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary-600 transition-colors px-2 py-1.5 rounded-md hover:bg-primary-50"
                                title="Change Chart Type"
                                aria-label="Change chart type"
                                aria-expanded={showTypeSelector}
                            >
                                {(() => {
                                    const TypeIcon = CHART_TYPE_ICONS[currentType];
                                    return <TypeIcon className="w-4 h-4" />;
                                })()}
                                <CaretDown className="w-3 h-3"  weight="duotone"/>
                            </button>
                            {showTypeSelector && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setShowTypeSelector(false)} />
                                    <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-medium z-20 py-1 min-w-30">
                                        {config.allowedTypes.map((t) => {
                                            const TypeIcon = CHART_TYPE_ICONS[t];
                                            return (
                                                <button
                                                    key={t}
                                                    onClick={() => {
                                                        onTypeChange(id, t);
                                                        setShowTypeSelector(false);
                                                    }}
                                                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs capitalize hover:bg-gray-50 transition-colors ${
                                                        t === currentType ? 'text-primary-600 font-medium bg-primary-50' : 'text-gray-600'
                                                    }`}
                                                >
                                                    <TypeIcon className="w-3.5 h-3.5" />
                                                    {t} chart
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* Export Menu */}
                    <div className="relative">
                        <button
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            className="flex items-center justify-center w-7 h-7 text-gray-400 hover:text-primary-600 transition-colors rounded-md hover:bg-primary-50"
                            title="Export options"
                            aria-label="Export options"
                            aria-expanded={showExportMenu}
                        >
                            <DownloadSimple className="w-4 h-4"  weight="duotone"/>
                        </button>
                        {showExportMenu && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
                                <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-medium z-20 py-1 min-w-35">
                                    <button
                                        onClick={() => { handleExportPNG(); setShowExportMenu(false); }}
                                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        <FileImage className="w-3.5 h-3.5 text-primary-500" />
                                        Save as PNG
                                    </button>
                                    <button
                                        onClick={() => { handleExportCSV(); setShowExportMenu(false); }}
                                        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        <FileText className="w-3.5 h-3.5 text-green-500"  weight="duotone"/>
                                        Export Data (CSV)
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        className="flex items-center justify-center w-7 h-7 text-gray-400 hover:text-primary-600 transition-colors rounded-md hover:bg-primary-50"
                        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    >
                        {isFullscreen ? <ArrowsIn className="w-4 h-4"  weight="duotone"/> : <ArrowsOut className="w-4 h-4"  weight="duotone"/>}
                    </button>

                    {/* Remove Chart */}
                    <button
                        onClick={() => onRemove(id)}
                        className="flex items-center justify-center w-7 h-7 text-gray-400 hover:text-red-500 transition-colors rounded-md hover:bg-red-50"
                        title="Remove chart"
                        aria-label="Remove chart"
                    >
                        <Trash className="w-4 h-4"  weight="duotone"/>
                    </button>
                </div>
            </div>

            {/* Chart Area */}
            <div className={`px-3 pb-2 relative min-w-0 min-h-0 ${isFullscreen ? 'min-h-100 flex-1' : 'h-70'}`} ref={chartRef}>
                {config.data.length === 0 ? (
                    <p className="h-full flex items-center justify-center text-sm text-gray-500">No rows match this chart.</p>
                ) : (
                    // A positive first size stops recharts warning before the container is measured.
                    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
                        {renderChart(config)}
                    </ResponsiveContainer>
                )}
            </div>

            {config.note && <p className="px-5 pb-2 text-xs text-gray-500">{config.note}</p>}

            {/* Narrative Insight */}
            {config.insight && (
                <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex items-start gap-2 shrink-0">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-600 leading-relaxed">
                        {config.insight}
                    </p>
                </div>
            )}
        </div>
    );

    if (isFullscreen) {
        return (
            <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-auto p-4 sm:p-8">
                {cardContent}
            </div>
        );
    }

    return cardContent;
}

function renderChart(config: ChartConfig): React.ReactElement {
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
                { [xKey]: 'Others', [valueKey]: sorted.slice(MAX_PIE_SLICES - 1).reduce((sum, row) => sum + Number(row[valueKey]), 0) },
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
                        `${String(name || '').length > 10 ? String(name || '').slice(0, 10) + '…' : (name || '')} ${((percent || 0) * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                    style={{ fontSize: 11 }}
                >
                    {slices.map((_, i) => (
                        <Cell key={i} fill={isFolded && i === slices.length - 1 ? OTHERS_COLOR : CHART_COLORS[i % CHART_COLORS.length]} />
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
                <XAxis type="number" dataKey={xKey} name={config.xName} domain={['auto', 'auto']} tick={tick} tickFormatter={formatAxisTick} axisLine={{ stroke: '#E4E4E7' }} tickLine={false} />
                <YAxis type="number" dataKey={series[0].key} name={series[0].name} domain={['auto', 'auto']} tick={tick} tickFormatter={formatAxisTick} axisLine={false} tickLine={false} width={50} />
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
            <YAxis
                tick={tick}
                tickFormatter={formatAxisTick}
                axisLine={false}
                tickLine={false}
                width={50}
            />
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

// ─── Data Table ────────────────────────────────────────────
function DataTable({ schema, rows, onOverrideChange }: {
    schema: ColumnSchema[];
    rows: Record<string, string>[];
    onOverrideChange: (colName: string, override: ColumnOverride) => void;
}): React.ReactElement {
    const [sortCol, setSortCol] = useState<string | null>(null);
    const [sortAsc, setSortAsc] = useState(true);
    const [visibleCount, setVisibleCount] = useState(100);
    const [searchQuery, setSearchQuery] = useState('');
    const [editingCol, setEditingCol] = useState<string | null>(null);

    const visibleSchema = useMemo(() => schema.filter(s => !s.hidden), [schema]);
    const headers = useMemo(() => visibleSchema.map(s => s.name), [visibleSchema]);
    const hiddenSchema = schema.filter(s => s.hidden);

    const handleSort = useCallback((col: string) => {
        if (sortCol === col) {
            setSortAsc((prev) => !prev);
        } else {
            setSortCol(col);
            setSortAsc(true);
        }
    }, [sortCol]);

    const filteredRows = useMemo(() => {
        if (!searchQuery.trim()) return rows;
        const q = searchQuery.toLowerCase();
        return rows.filter((row) =>
            headers.some((h) => String(row[h] || '').toLowerCase().includes(q))
        );
    }, [rows, searchQuery, headers]);

    const sortedRows = useMemo(() => {
        const column = visibleSchema.find((c) => c.name === sortCol);
        if (!column) return filteredRows;
        const key = (row: Record<string, string>) =>
            column.type === 'date' ? parseDate(row[column.name], column.dayFirst) ?? NaN
                : column.type === 'numeric' ? parseNumber(row[column.name], column.decimal)
                    : NaN;
        const direction = sortAsc ? 1 : -1;
        return [...filteredRows].sort((a, b) => {
            const na = key(a);
            const nb = key(b);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return (na - nb) * direction;
            // Cells without a number or date go last in both directions.
            if (!Number.isNaN(na) || !Number.isNaN(nb)) return Number.isNaN(na) ? 1 : -1;
            return (a[column.name] || '').localeCompare(b[column.name] || '', undefined, { numeric: true }) * direction;
        });
    }, [filteredRows, sortCol, sortAsc, visibleSchema]);
    const displayRows = sortedRows.slice(0, visibleCount);

    return (
        <div className="bg-white border border-gray-100 rounded-xl shadow-soft overflow-hidden flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3 border-b border-gray-100 gap-3 shrink-0">
                <div className="flex items-center gap-2">
                    <Table className="w-4 h-4 text-gray-400"  weight="duotone"/>
                    <h3 className="text-sm font-semibold text-gray-700">Data Preview</h3>
                    <span className="text-xs text-gray-400">
                        {filteredRows.length} rows found
                    </span>
                </div>
                <div className="relative group min-w-60">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors">
                        <Funnel className="w-3.5 h-3.5"  weight="duotone"/>
                    </div>
                    <input
                        type="text"
                        placeholder="Search data..."
                        aria-label="Search data"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-400 transition-all"
                    />
                    {searchQuery && (
                        <button 
                            aria-label="Clear search"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
                        >
                            <X className="w-3.5 h-3.5"  weight="duotone"/>
                        </button>
                    )}
                </div>
            </div>
            {hiddenSchema.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 px-5 py-2 border-b border-gray-100 text-xs text-gray-500">
                    Hidden columns:
                    {hiddenSchema.map((col) => (
                        <button
                            key={col.name}
                            onClick={() => onOverrideChange(col.name, { hidden: false })}
                            className="flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                        >
                            <Plus className="w-3 h-3" weight="duotone" />
                            {col.name}
                        </button>
                    ))}
                </div>
            )}
            <div className="overflow-auto max-h-100 scrollbar-themed relative">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 z-10 bg-white shadow-soft">
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 w-12">#</th>
                            {visibleSchema.map((col) => {
                                const h = col.name;
                                return (
                                <th
                                    key={h}
                                    aria-sort={sortCol === h ? (sortAsc ? 'ascending' : 'descending') : undefined}
                                    className="px-3 py-2 text-left text-xs font-medium text-gray-500 whitespace-nowrap group relative"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            className="flex items-center gap-1 cursor-pointer hover:text-primary-600 flex-1 text-left"
                                            onClick={() => handleSort(h)}
                                            title={`Sort by ${h} (${col.type})`}
                                        >
                                            <TextT className={`w-3.5 h-3.5 ${col.type === 'numeric' ? 'text-blue-500' : col.type === 'date' ? 'text-green-500' : 'text-orange-500'}`}  weight="duotone"/>
                                            {h}
                                            <ArrowsDownUp className={`w-3 h-3 transition-colors ${
                                                sortCol === h ? 'text-primary-500' : 'text-gray-300 group-hover:text-gray-400'
                                            }`}  weight="duotone"/>
                                        </button>
                                        <button
                                            onClick={() => setEditingCol(editingCol === h ? null : h)}
                                            aria-label={`Column options for ${h}`}
                                            aria-expanded={editingCol === h}
                                            className="md:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 hover:bg-gray-200 rounded text-gray-400 transition-opacity"
                                        >
                                            <CaretDown className="w-3 h-3"  weight="duotone"/>
                                        </button>
                                    </div>
                                    {editingCol === h && (
                                        <>
                                            <div className="fixed inset-0 z-20" onClick={() => setEditingCol(null)} />
                                            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-medium z-30 py-1 min-w-35 font-normal">
                                                <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Change Type</div>
                                                {(['numeric', 'categorical', 'date', 'text'] as const).map(t => (
                                                    <button
                                                        key={t}
                                                        onClick={() => {
                                                            onOverrideChange(h, { type: t });
                                                            setEditingCol(null);
                                                        }}
                                                        className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs capitalize hover:bg-gray-50 ${col.type === t ? 'text-primary-600 font-medium' : 'text-gray-600'}`}
                                                    >
                                                        {t}
                                                    </button>
                                                ))}
                                                <div className="my-1 border-t border-gray-100" />
                                                <button
                                                    onClick={() => {
                                                        onOverrideChange(h, { hidden: true });
                                                        setEditingCol(null);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                >
                                                    <EyeSlash className="w-3.5 h-3.5"  weight="duotone"/>
                                                    Hide Column
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {displayRows.map((row, idx) => (
                            <tr
                                key={idx}
                                className="border-b border-gray-50 hover:bg-primary-50/40 transition-colors"
                            >
                                <td className="px-3 py-1.5 text-xs text-gray-300 font-mono">{idx + 1}</td>
                                {headers.map((h) => (
                                    <td key={h} className="px-3 py-1.5 text-gray-600 whitespace-nowrap max-w-50 truncate" title={row[h]}>
                                        {row[h] !== undefined && row[h] !== null && row[h] !== '' ? row[h] : <span className="text-gray-300 italic">—</span>}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredRows.length > visibleCount && (
                    <div className="p-3 border-t border-gray-100 flex justify-center sticky bottom-0 bg-white/95 backdrop-blur-sm z-10">
                        <button
                            onClick={() => setVisibleCount((prev) => prev + 100)}
                            className="px-5 py-2 text-xs font-semibold rounded-lg bg-primary-50 text-primary-600 hover:bg-primary-100 hover:text-primary-700 transition-colors shadow-soft"
                        >
                            Load More ({filteredRows.length - visibleCount} remaining rows)
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Paste Zone ────────────────────────────────────────────
function PasteZone({ text, onTextChange, numberFormat, onNumberFormatChange, onSubmit }: {
    text: string;
    onTextChange: (text: string) => void;
    numberFormat: NumberFormat;
    onNumberFormatChange: (format: NumberFormat) => void;
    onSubmit: () => void;
}): React.ReactElement {
    const [dragOver, setDragOver] = useState(false);
    const fileImport = useFileImport(onTextChange);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) void fileImport.importFile(file);
    };

    return (
        <div
            className={`relative border-2 border-dashed rounded-2xl transition-all duration-200 ${
                dragOver
                    ? 'border-primary-400 bg-primary-50/50 scale-[1.01]'
                    : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
        >
            <div className="flex flex-col items-center justify-center py-12 px-6">
                <div className="w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
                    <ClipboardText className="w-6 h-6 text-primary-500"  weight="duotone"/>
                </div>
                <h2 className="text-lg font-semibold text-gray-800 mb-1">
                    Paste or Upload Your Data
                </h2>
                <p className="text-sm text-gray-400 mb-6 text-center max-w-md">
                    Copy data from Excel or Google Sheets and paste below, or drop a CSV or Excel file.
                    You can edit the data before analysis.
                </p>

                <div className="w-full max-w-3xl space-y-4">
                    <div className="relative group">
                        <textarea
                            aria-label="Table data"
                            value={text}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="Paste your table data here... (e.g. Columns separated by tabs or commas)"
                            className="w-full h-48 px-4 py-4 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-400 resize-none font-mono bg-white shadow-soft transition-all"
                            spellCheck={false}
                        />
                        {text && (
                            <button
                                onClick={() => onTextChange('')}
                                aria-label="Clear all"
                                className="absolute top-2 right-2 p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Clear all"
                            >
                                <X className="w-4 h-4"  weight="duotone"/>
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <FileImport controller={fileImport} />
                            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                                Number format
                                <select
                                    value={numberFormat}
                                    onChange={(e) => onNumberFormatChange(e.target.value === '.' ? '.' : e.target.value === ',' ? ',' : 'auto')}
                                    className="px-2 py-1 text-xs bg-white border border-gray-200 rounded-md"
                                >
                                    <option value="auto">Detect automatically</option>
                                    <option value=".">1,234.56</option>
                                    <option value=",">1.234,56</option>
                                </select>
                            </label>
                        </div>

                        <button
                            onClick={onSubmit}
                            disabled={!text.trim()}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-2.5 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-soft hover:shadow-medium active:scale-95"
                        >
                            <ChartBar className="w-4 h-4"  weight="duotone"/>
                            Analyze & Visualize Data
                        </button>
                    </div>
                </div>
                
                {text.length > 0 && (
                    <p className="mt-4 text-xs text-gray-400 flex items-center gap-1">
                        <Check className="w-3 h-3 text-green-500"  weight="duotone"/>
                        {text.split(/\r\n|\r|\n/).filter(l => l.trim()).length} lines in editor
                    </p>
                )}
            </div>
        </div>
    );
}

// ─── Main Component ────────────────────────────────────────
export function InstantVisualizerContent(): React.ReactElement {
    const [saved, setSaved] = usePersistentState(STORAGE_KEY, EMPTY_STATE, isVisualizerState);
    const { text, isOpen, numberFormat, overrides, charts } = saved;
    const [error, setError] = useState<string | null>(null);
    const [showPivotPanel, setShowPivotPanel] = useState(false);
    const clearDialogRef = useRef<HTMLDialogElement>(null);

    // Carry over text saved by the previous version, then free the space its copies used.
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                const legacy = localStorage.getItem(LEGACY_KEYS[0]);
                LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
                if (legacy) setSaved((prev) => (prev.text ? prev : { ...prev, text: legacy }));
            } catch {
                // storage is blocked
            }
        }, 0);
        return () => clearTimeout(timer);
    }, [setSaved]);

    const table = useMemo(() => (isOpen ? parseTable(text) : null), [isOpen, text]);
    const analysis: DatasetAnalysis | null = useMemo(
        () => (table ? analyzeDataset(table.headers, table.rows, overrides, numberFormat) : null),
        [table, overrides, numberFormat],
    );
    const chartViews = useMemo(
        () =>
            analysis
                ? charts.flatMap((spec) => {
                    const config = buildChart(spec, analysis);
                    return config ? [{ spec, config }] : [];
                })
                : [],
        [analysis, charts],
    );

    const handleOverrideChange = useCallback((colName: string, override: ColumnOverride) => {
        setSaved((prev) => ({ ...prev, overrides: { ...prev.overrides, [colName]: { ...prev.overrides[colName], ...override } } }));
    }, [setSaved]);

    const handleAnalyze = () => {
        const parsed = parseTable(text);
        if (parsed.rows.length === 0) {
            setError('No data rows found. Ensure your data includes a header row and at least one data row.');
            return;
        }
        if (parsed.raggedRows > 0) {
            toast.warning(`${parsed.raggedRows} rows have more or fewer cells than the header. Check the column alignment.`);
        }
        setError(null);
        setShowPivotPanel(false);
        const recommended = recommendCharts(analyzeDataset(parsed.headers, parsed.rows, {}, numberFormat));
        setSaved((prev) => ({ ...prev, isOpen: true, overrides: {}, charts: recommended }));
    };

    const handleClear = () => {
        setError(null);
        setShowPivotPanel(false);
        setSaved(EMPTY_STATE);
    };

    const handleEditData = () => {
        setShowPivotPanel(false);
        setSaved((prev) => ({ ...prev, isOpen: false }));
    };

    const handleChartTypeChange = useCallback((id: string, type: ChartType) => {
        setSaved((prev) => ({ ...prev, charts: prev.charts.map((c) => (c.id === id ? { ...c, type } : c)) }));
    }, [setSaved]);

    const handleAddChart = (pivot: PivotConfig, type: ChartType) => {
        const spec: ChartSpec = { id: `manual-${Date.now()}`, type, pivot };
        setSaved((prev) => ({ ...prev, charts: [...prev.charts, spec] }));
        setShowPivotPanel(false);
    };

    const handleRemoveChart = useCallback((id: string) => {
        setSaved((prev) => ({ ...prev, charts: prev.charts.filter((c) => c.id !== id) }));
    }, [setSaved]);

    // Build KPI cards data
    const kpiCards = useMemo(() => {
        if (!analysis) return [];
        const columns = analysis.schema.filter((s) => !s.hidden);
        const cards: { label: string; value: string; sub?: string; icon: React.ComponentType<{ className?: string }>; color: string }[] = [
            {
                label: 'Total Rows',
                value: analysis.rows.length.toLocaleString(),
                sub: `${columns.length} columns`,
                icon: FileXls,
                color: CHART_COLORS[0],
            },
        ];

        const measures = columns.filter((s) => s.type === 'numeric').flatMap((column) => {
            const stats = summarize(analysis.rows, column);
            return stats ? [{ column, stats }] : [];
        });
        for (const { column, stats } of measures.slice(0, 4)) {
            const isAverage = column.defaultAggregation === 'avg';
            cards.push({
                label: `${isAverage ? 'Average' : 'Total'} ${column.name}`,
                value: formatNumber(isAverage ? stats.mean : stats.sum),
                sub: `min ${formatNumber(stats.min)} · max ${formatNumber(stats.max)}`,
                icon: isAverage ? Calculator : Hash,
                color: CHART_COLORS[cards.length % CHART_COLORS.length],
            });
        }

        if (measures.length === 0) {
            for (const column of columns.filter((s) => s.type === 'categorical' || s.type === 'date').slice(0, 4)) {
                cards.push({
                    label: column.name,
                    value: column.uniqueCount.toLocaleString(),
                    sub: 'distinct values',
                    icon: column.type === 'date' ? TrendUp : Stack,
                    color: CHART_COLORS[cards.length % CHART_COLORS.length],
                });
            }
        }

        return cards;
    }, [analysis]);

    // ─── No data yet → show paste zone ─────────────────────
    if (!analysis) {
        return (
            <div className="space-y-4">
                <PasteZone
                    text={text}
                    onTextChange={(value) => setSaved((prev) => ({ ...prev, text: value }))}
                    numberFormat={numberFormat}
                    onNumberFormatChange={(value) => setSaved((prev) => ({ ...prev, numberFormat: value }))}
                    onSubmit={handleAnalyze}
                />
                {error && (
                    <div role="alert" className="flex items-start gap-2 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm animate-in fade-in slide-in-from-top-2 duration-300">
                        <WarningCircle className="w-5 h-5 shrink-0"  weight="duotone"/>
                        <p className="leading-relaxed">{error}</p>
                    </div>
                )}
            </div>
        );
    }

    // ─── Dashboard ─────────────────────────────────────────
    return (
        <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex items-center justify-between animate-in fade-in duration-500">
                <div className="flex items-center gap-2">
                    <ChartBar className="w-5 h-5 text-primary-500"  weight="duotone"/>
                    <h2 className="text-base font-semibold text-gray-800">
                        Dashboard
                    </h2>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        {analysis.rows.length} rows
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        aria-expanded={showPivotPanel}
                        onClick={() => setShowPivotPanel(!showPivotPanel)}
                        className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-700 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-colors font-medium border border-primary-200"
                    >
                        <Plus className="w-3.5 h-3.5"  weight="duotone"/>
                        Add Chart
                    </button>
                    <button
                        onClick={handleEditData}
                        className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors font-medium border border-gray-200"
                    >
                        <Table className="w-3.5 h-3.5"  weight="duotone"/>
                        Edit Data
                    </button>
                    <button
                        onClick={() => clearDialogRef.current?.showModal()}
                        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors font-medium"
                    >
                        <Trash className="w-3.5 h-3.5"  weight="duotone"/>
                        Clear Data
                    </button>
                </div>
            </div>

            {/* Clear Confirmation Modal */}
            <dialog
                ref={clearDialogRef}
                aria-labelledby="clear-dashboard-title"
                className="m-auto w-full max-w-sm rounded-2xl bg-white p-0 shadow-xl overscroll-contain backdrop:bg-gray-900/40 backdrop:backdrop-blur-sm"
            >
                <div className="p-6">
                    <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600">
                        <Trash className="w-6 h-6"  weight="duotone"/>
                    </div>
                    <h2 id="clear-dashboard-title" className="text-lg font-semibold text-gray-900 mb-2">Clear Dashboard?</h2>
                    <p className="text-sm text-gray-500">
                        Are you sure you want to clear the dashboard? All your uploaded data and custom charts will be permanently removed.
                    </p>
                </div>
                <form method="dialog" className="p-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row gap-2 sm:justify-end">
                    <button autoFocus className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors">
                        Cancel
                    </button>
                    <button
                        onClick={handleClear}
                        className="px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-colors shadow-soft"
                    >
                        Yes, Clear Data
                    </button>
                </form>
            </dialog>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {kpiCards.map((card, i) => (
                    <KpiCard key={card.label} index={i} {...card} />
                ))}
            </div>

            {/* Pivot Config Panel */}
            {showPivotPanel && (
                <PivotConfigPanel
                    schema={analysis.schema.filter((s) => !s.hidden)}
                    onApply={handleAddChart}
                    onCancel={() => setShowPivotPanel(false)}
                />
            )}

            {/* Charts List */}
            {chartViews.length === 0 && !showPivotPanel && (
                <div className="bg-white border border-gray-100 rounded-xl p-8 text-center animate-in fade-in duration-500">
                    <ChartBar className="w-8 h-8 text-gray-300 mx-auto mb-2"  weight="duotone"/>
                    <p className="text-sm text-gray-400">
                        No charts yet. Click &quot;Add Chart&quot; to create one.
                    </p>
                </div>
            )}

            {/* Manual / Pivot Charts */}
            {chartViews.length > 0 && (
                <div className="animate-in fade-in duration-500">
                    <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        Your Charts
                    </h3>
                    <div className={`grid gap-4 ${
                        chartViews.length === 1
                            ? 'grid-cols-1 md:grid-cols-2' // ensure it does not stretch too wide if there's only 1
                            : 'grid-cols-1 lg:grid-cols-2'
                    }`}>
                        {chartViews.map(({ spec, config }, i) => (
                            <ChartCard
                                key={spec.id}
                                id={spec.id}
                                config={config}
                                pivot={spec.pivot}
                                onTypeChange={handleChartTypeChange}
                                index={i + kpiCards.length}
                                onRemove={handleRemoveChart}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Data Table */}
            <DataTable schema={analysis.schema} rows={analysis.rows} onOverrideChange={handleOverrideChange} />
        </div>
    );
}
