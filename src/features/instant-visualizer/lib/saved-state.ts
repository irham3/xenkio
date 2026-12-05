import { isArrayOf, isRecord, isString } from '@/features/data-verifier/lib/storage';
import type { ChartSpec, ColumnOverride, ColumnType, FilterCondition, VisualizerState } from '../types';

const isColumnType = (value: unknown): value is ColumnType =>
    value === 'numeric' || value === 'date' || value === 'categorical' || value === 'text';

const isOverride = (value: unknown): value is ColumnOverride =>
    isRecord(value) &&
    (value.type === undefined || isColumnType(value.type)) &&
    (value.hidden === undefined || typeof value.hidden === 'boolean');

const isFilter = (value: unknown): value is FilterCondition =>
    isRecord(value) &&
    isString(value.column) &&
    isString(value.value) &&
    ['equals', 'not_equals', 'contains', 'greater_than', 'less_than'].some((operator) => operator === value.operator);

const isSpec = (value: unknown): value is ChartSpec => {
    if (!isRecord(value) || !isString(value.id) || !isRecord(value.pivot)) return false;
    const { pivot } = value;
    return (
        ['line', 'bar', 'area', 'pie', 'scatter'].some((type) => type === value.type) &&
        isString(pivot.groupByColumn) &&
        isArrayOf(pivot.valueColumns, isString) &&
        ['sum', 'avg', 'count', 'min', 'max'].some((aggregation) => aggregation === pivot.aggregation) &&
        (pivot.filters === undefined || isArrayOf(pivot.filters, isFilter)) &&
        (pivot.dateGroup === undefined ||
            ['daily', 'weekly', 'monthly', 'yearly'].some((group) => group === pivot.dateGroup))
    );
};

export const isVisualizerState = (value: unknown): value is VisualizerState =>
    isRecord(value) &&
    isString(value.text) &&
    typeof value.isOpen === 'boolean' &&
    (value.numberFormat === 'auto' || value.numberFormat === '.' || value.numberFormat === ',') &&
    isRecord(value.overrides) &&
    Object.values(value.overrides).every(isOverride) &&
    isArrayOf(value.charts, isSpec);
