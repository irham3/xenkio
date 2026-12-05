'use client';

import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
    Trash,
    Table,
    ChartBar,
    TrendUp,
    FileXls,
    Hash,
    Stack,
    WarningCircle,
    Plus,
    Calculator,
} from '@phosphor-icons/react/dist/ssr';
import { EmptyState } from '@/components/shared';
import { toast } from 'sonner';
import { parseTable } from '@/features/data-verifier/lib/table';
import { usePersistentState } from '@/features/data-verifier/lib/storage';
import { analyzeDataset, buildChart, formatNumber, recommendCharts, summarize } from '../lib/data-analyzer';
import { isVisualizerState } from '../lib/saved-state';
import type { DatasetAnalysis, ChartSpec, ChartType, PivotConfig, ColumnOverride } from '../types';
import { STORAGE_KEY, EMPTY_STATE, LEGACY_KEYS } from '../constants';
import { PasteZone } from './paste-zone';
import { KpiCard } from './kpi-card';
import { PivotConfigPanel } from './pivot-config-panel';
import { ChartCard } from './chart-card';
import { DataTable } from './data-table';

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

    const handleOverrideChange = useCallback(
        (colName: string, override: ColumnOverride) => {
            setSaved((prev) => ({
                ...prev,
                overrides: { ...prev.overrides, [colName]: { ...prev.overrides[colName], ...override } },
            }));
        },
        [setSaved],
    );

    const handleAnalyze = () => {
        const parsed = parseTable(text);
        if (parsed.rows.length === 0) {
            setError('No data rows found. Ensure your data includes a header row and at least one data row.');
            return;
        }
        if (parsed.raggedRows > 0) {
            toast.warning(
                `${parsed.raggedRows} rows have more or fewer cells than the header. Check the column alignment.`,
            );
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

    const handleChartTypeChange = useCallback(
        (id: string, type: ChartType) => {
            setSaved((prev) => ({ ...prev, charts: prev.charts.map((c) => (c.id === id ? { ...c, type } : c)) }));
        },
        [setSaved],
    );

    const handleAddChart = (pivot: PivotConfig, type: ChartType) => {
        const spec: ChartSpec = { id: `manual-${Date.now()}`, type, pivot };
        setSaved((prev) => ({ ...prev, charts: [...prev.charts, spec] }));
        setShowPivotPanel(false);
    };

    const handleRemoveChart = useCallback(
        (id: string) => {
            setSaved((prev) => ({ ...prev, charts: prev.charts.filter((c) => c.id !== id) }));
        },
        [setSaved],
    );

    // Build KPI cards data
    const kpiCards = useMemo(() => {
        if (!analysis) return [];
        const columns = analysis.schema.filter((s) => !s.hidden);
        const cards: {
            label: string;
            value: string;
            sub?: string;
            icon: React.ComponentType<{ className?: string }>;
        }[] = [
            {
                label: 'Total rows',
                value: analysis.rows.length.toLocaleString(),
                sub: `${columns.length} columns`,
                icon: FileXls,
            },
        ];

        const measures = columns
            .filter((s) => s.type === 'numeric')
            .flatMap((column) => {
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
            });
        }

        if (measures.length === 0) {
            for (const column of columns.filter((s) => s.type === 'categorical' || s.type === 'date').slice(0, 4)) {
                cards.push({
                    label: column.name,
                    value: column.uniqueCount.toLocaleString(),
                    sub: 'distinct values',
                    icon: column.type === 'date' ? TrendUp : Stack,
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
                    <div
                        role="alert"
                        className="flex items-start gap-2 p-4 bg-error-50 border border-red-100 rounded-xl text-error-600 text-sm animate-in fade-in slide-in-from-top-2 duration-300"
                    >
                        <WarningCircle className="w-5 h-5 shrink-0" weight="duotone" />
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
            <div className="flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-500">
                <div className="flex items-center gap-2">
                    <ChartBar className="w-5 h-5 text-primary-500" weight="duotone" />
                    <h2 className="text-base font-semibold text-ink">Dashboard</h2>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        {analysis.rows.length} rows
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        aria-expanded={showPivotPanel}
                        onClick={() => setShowPivotPanel(!showPivotPanel)}
                        className="flex min-h-11 items-center gap-1.5 text-xs text-primary-600 hover:text-primary-700 px-3 py-1.5 rounded-full hover:bg-primary-50 transition-colors font-medium border border-primary-200"
                    >
                        <Plus className="w-3.5 h-3.5" weight="duotone" />
                        Add chart
                    </button>
                    <button
                        onClick={handleEditData}
                        className="flex min-h-11 items-center gap-1.5 text-xs text-gray-600 hover:text-ink px-3 py-1.5 rounded-full hover:bg-gray-100 transition-colors font-medium border border-gray-200"
                    >
                        <Table className="w-3.5 h-3.5" weight="duotone" />
                        Edit data
                    </button>
                    <button
                        onClick={() => clearDialogRef.current?.showModal()}
                        className="flex min-h-11 items-center gap-1.5 text-xs text-gray-500 hover:text-error-600 px-3 py-1.5 rounded-full hover:bg-error-50 transition-colors font-medium"
                    >
                        <Trash className="w-3.5 h-3.5" weight="duotone" />
                        Clear data
                    </button>
                </div>
            </div>

            {/* Clear Confirmation Modal */}
            <dialog
                ref={clearDialogRef}
                aria-labelledby="clear-dashboard-title"
                className="m-auto w-full max-w-sm rounded-2xl bg-white p-0 shadow-soft overscroll-contain backdrop:bg-gray-900/40 "
            >
                <div className="p-6">
                    <h2 id="clear-dashboard-title" className="text-lg font-semibold text-ink mb-2">
                        Clear dashboard?
                    </h2>
                    <p className="text-sm text-gray-500">
                        All uploaded data and custom charts will be permanently removed
                    </p>
                </div>
                <form
                    method="dialog"
                    className="p-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row gap-2 sm:justify-end"
                >
                    <button autoFocus className="btn-secondary text-sm">
                        Cancel
                    </button>
                    <button
                        onClick={handleClear}
                        className="min-h-11 px-5 py-2 rounded-full bg-error-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
                    >
                        Yes, clear data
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
                <EmptyState className="panel">Click &quot;Add chart&quot; to create one</EmptyState>
            )}

            {/* Manual / Pivot Charts */}
            {chartViews.length > 0 && (
                <div className="animate-in fade-in duration-500">
                    <h3 className="text-xs font-medium text-gray-400 mb-3">Your charts</h3>
                    <div
                        className={`grid gap-4 ${
                            chartViews.length === 1
                                ? 'grid-cols-1 md:grid-cols-2' // ensure it does not stretch too wide if there's only 1
                                : 'grid-cols-1 lg:grid-cols-2'
                        }`}
                    >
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
