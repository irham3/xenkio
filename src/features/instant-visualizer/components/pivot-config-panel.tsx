'use client';

import { useState } from 'react';
import {
    ChartBar,
    TrendUp,
    CaretDown,
    CaretUp,
    Hash,
    Gear,
    Plus,
    X,
    Funnel,
    Users,
    Calculator,
    Check,
} from '@phosphor-icons/react/dist/ssr';
import type {
    ChartType,
    PivotConfig,
    AggregationType,
    ColumnSchema,
    FilterCondition,
    FilterOperator,
    DateGroupType,
} from '../types';
import {
    CHART_COLORS,
    DATE_GROUPS,
    AGGREGATIONS,
    AGG_LABELS,
    BUILDER_TYPES,
    FILTER_OPERATOR_LABELS,
    FILTER_OPERATORS,
} from '../constants';
import { CHART_TYPE_ICONS } from './chart-card';

// ─── Pivot Config Panel ────────────────────────────────────
export function PivotConfigPanel({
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

    const isDateCol = allCols.find((c) => c.name === groupBy)?.type === 'date';
    // Counting works on any column, every other method needs numbers.
    const valueOptions = aggregation === 'count' ? allCols : numericCols;
    const valueCols = selectedCols.filter((name) => valueOptions.some((col) => col.name === name));

    const toggleValueCol = (col: string) => {
        setValueCols(
            valueCols.includes(col)
                ? valueCols.filter((c) => c !== col)
                : [...valueCols, col].slice(-CHART_COLORS.length),
        );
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
        <div className="panel overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center gap-2">
                    <Gear className="w-4 h-4 text-primary-700" weight="duotone" />
                    <h3 className="text-sm font-semibold text-gray-700">Custom chart builder</h3>
                </div>
                <button
                    onClick={onCancel}
                    aria-label="Close chart builder"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:text-ink hover:bg-washi-deep transition-colors"
                >
                    <X className="w-4 h-4" weight="duotone" />
                </button>
            </div>

            <div className="p-5 space-y-5">
                {/* Group By */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                        <Users className="w-3.5 h-3.5" weight="duotone" />
                        Category (x-axis)
                    </label>
                    <select
                        aria-label="Category column"
                        value={groupBy}
                        onChange={(e) => setGroupBy(e.target.value)}
                        className="field text-sm"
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
                        <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                            <TrendUp className="w-3.5 h-3.5" weight="duotone" />
                            Date grouping
                        </label>
                        <div className="flex gap-1.5">
                            {DATE_GROUPS.map((mode) => (
                                <button
                                    key={mode}
                                    aria-pressed={dateGroup === mode}
                                    onClick={() => setDateGroup(mode)}
                                    className={`min-h-11 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border capitalize ${
                                        dateGroup === mode
                                            ? 'bg-solid border-ink text-white'
                                            : 'bg-surface border-gray-300 text-gray-600 hover:bg-washi-deep'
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
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                        <Hash className="w-3.5 h-3.5" />
                        Value (y-axis)
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {valueOptions.map((col) => {
                            const isSelected = valueCols.includes(col.name);
                            return (
                                <button
                                    key={col.name}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleValueCol(col.name)}
                                    className={`min-h-11 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                                        isSelected
                                            ? 'bg-solid border-ink text-white'
                                            : 'bg-surface border-gray-300 text-gray-600 hover:bg-washi-deep'
                                    }`}
                                >
                                    {isSelected && <Check className="w-3 h-3 inline mr-1" weight="duotone" />}
                                    {col.name}
                                </button>
                            );
                        })}
                        {valueOptions.length === 0 && (
                            <p className="text-xs text-gray-500 ">
                                No numeric columns detected. Use Count, or change a column type in the data preview.
                            </p>
                        )}
                    </div>
                </div>

                {/* Aggregation */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                        <Calculator className="w-3.5 h-3.5" />
                        Aggregation method
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {AGGREGATIONS.map((key) => (
                            <button
                                key={key}
                                aria-pressed={aggregation === key}
                                onClick={() => setAggregation(key)}
                                className={`min-h-11 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                                    aggregation === key
                                        ? 'bg-solid border-ink text-white'
                                        : 'bg-surface border-gray-300 text-gray-600 hover:bg-washi-deep'
                                }`}
                            >
                                {AGG_LABELS[key]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Chart Type */}
                <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
                        <ChartBar className="w-3.5 h-3.5" weight="duotone" />
                        Chart type
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                        {BUILDER_TYPES.map((t) => {
                            const TypeIcon = CHART_TYPE_ICONS[t];
                            return (
                                <button
                                    key={t}
                                    aria-pressed={chartType === t}
                                    onClick={() => setChartType(t)}
                                    className={`flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border capitalize ${
                                        chartType === t
                                            ? 'bg-solid border-ink text-white'
                                            : 'bg-surface border-gray-300 text-gray-600 hover:bg-washi-deep'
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
                        className="flex min-h-11 items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-primary-600 transition-colors"
                    >
                        <Funnel className="w-3.5 h-3.5" weight="duotone" />
                        {showFilters ? 'Close filter' : 'Filter data'}
                        {showFilters ? (
                            <CaretUp className="w-3 h-3" weight="duotone" />
                        ) : (
                            <CaretDown className="w-3 h-3" weight="duotone" />
                        )}
                    </button>

                    {showFilters && (
                        <div className="mt-3 space-y-3">
                            {/* Active Filters */}
                            {filters.length > 0 && (
                                <div className="space-y-1.5">
                                    {filters.map((f, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-lg px-3 py-2"
                                        >
                                            <span className="text-xs text-gray-600">
                                                <span className="font-semibold text-ink">{f.column}</span>{' '}
                                                <span className="text-primary-600">
                                                    {FILTER_OPERATOR_LABELS[f.operator]}
                                                </span>{' '}
                                                <span className="font-semibold text-ink">&quot;{f.value}&quot;</span>
                                            </span>
                                            <button
                                                aria-label={`Remove filter on ${f.column}`}
                                                onClick={() => removeFilter(i)}
                                                className="flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-red-600 transition-colors"
                                            >
                                                <X className="w-3.5 h-3.5" weight="duotone" />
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
                                    className="field min-w-0 flex-1 text-xs"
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
                                    onChange={(e) =>
                                        setNewFilterOp(FILTER_OPERATORS.find((op) => op === e.target.value) ?? 'equals')
                                    }
                                    className="field min-w-0 flex-1 text-xs"
                                >
                                    {FILTER_OPERATORS.map((op) => (
                                        <option key={op} value={op}>
                                            {FILTER_OPERATOR_LABELS[op]}
                                        </option>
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
                                    className="shrink-0 flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-600 hover:bg-primary-100 disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4" weight="duotone" />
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
                        className="flex-1 flex min-h-11 items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-solid text-white text-sm font-semibold hover:bg-solid-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <Check className="w-4 h-4" weight="duotone" />
                        Create chart
                    </button>
                    <button onClick={onCancel} className="btn-secondary text-sm">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
