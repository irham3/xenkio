import type { ChartType, AggregationType, FilterOperator, DateGroupType, VisualizerState } from './types';

// Categorical order checked for colour-vision deficiency; assigned in order, never cycled by rank.
export const CHART_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];

export const OTHERS_COLOR = '#a1a1aa';

export const MAX_PIE_SLICES = 7;

export const STORAGE_KEY = 'xenkio_instant_visualizer_v2';

export const LEGACY_KEYS = ['visualizer-raw-data', 'visualizer-charts', 'visualizer-analysis'];

export const EMPTY_STATE: VisualizerState = {
    text: '',
    isOpen: false,
    numberFormat: 'auto',
    overrides: {},
    charts: [],
};

// ─── Constants ────────────────────────────────────
export const AGG_LABELS: Record<AggregationType, string> = {
    sum: 'Total sum',
    avg: 'Average',
    count: 'Count',
    min: 'Minimum',
    max: 'Maximum',
};

export const FILTER_OPERATOR_LABELS: Record<FilterOperator, string> = {
    equals: 'Equals',
    not_equals: 'Not equals',
    contains: 'Contains',
    greater_than: 'Greater than',
    less_than: 'Less than',
};

export const AGGREGATIONS: AggregationType[] = ['sum', 'avg', 'count', 'min', 'max'];

export const FILTER_OPERATORS: FilterOperator[] = ['equals', 'not_equals', 'contains', 'greater_than', 'less_than'];

export const DATE_GROUPS: DateGroupType[] = ['daily', 'weekly', 'monthly', 'yearly'];

export const BUILDER_TYPES: ChartType[] = ['bar', 'line', 'area', 'pie'];
