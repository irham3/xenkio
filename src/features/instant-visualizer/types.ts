export type ColumnType = 'numeric' | 'date' | 'categorical' | 'text';

export type DecimalSeparator = '.' | ',';

export type NumberFormat = 'auto' | DecimalSeparator;

export interface ColumnSchema {
    name: string;
    type: ColumnType;
    uniqueCount: number;
    nullCount: number;
    decimal: DecimalSeparator;
    /** How an ambiguous date such as 03/04/2024 is read */
    dayFirst: boolean;
    /** Sum for amounts, average for prices, rates, ages and percentages */
    defaultAggregation: 'sum' | 'avg';
    hidden: boolean;
}

export interface NumericStats {
    min: number;
    max: number;
    sum: number;
    mean: number;
    count: number;
}

export type ChartType = 'line' | 'bar' | 'area' | 'pie' | 'scatter';

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';

export type FilterOperator = 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';

export interface FilterCondition {
    column: string;
    operator: FilterOperator;
    value: string;
}

export type DateGroupType = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface PivotConfig {
    /** Column used for grouping rows (X-axis / labels); the X measure of a scatter plot */
    groupByColumn: string;
    /** Columns used as values (Y-axis) */
    valueColumns: string[];
    /** Aggregation function for each value column */
    aggregation: AggregationType;
    /** Filters to apply before aggregating */
    filters?: FilterCondition[];
    /** Date formatting mode if X-axis is a date */
    dateGroup?: DateGroupType;
}

/** What the user asked for. Chart data is always rebuilt from the current rows. */
export interface ChartSpec {
    id: string;
    type: ChartType;
    pivot: PivotConfig;
}

export type ChartPoint = Record<string, string | number | null>;

export interface ChartConfig {
    title: string;
    type: ChartType;
    xKey: string;
    xName: string;
    /** Generic keys keep column names with dots or clashing names out of the chart data */
    series: { key: string; name: string }[];
    data: ChartPoint[];
    allowedTypes: ChartType[];
    insight?: string;
    /** Explains rows or groups that are not shown */
    note?: string;
}

export interface ColumnOverride {
    type?: ColumnType;
    hidden?: boolean;
}

export interface DatasetAnalysis {
    rows: Record<string, string>[];
    schema: ColumnSchema[];
}

export interface VisualizerState {
    text: string;
    /** True once the dashboard has been generated from `text` */
    isOpen: boolean;
    numberFormat: NumberFormat;
    overrides: Record<string, ColumnOverride>;
    charts: ChartSpec[];
}
