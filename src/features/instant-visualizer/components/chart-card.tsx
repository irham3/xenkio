'use client';

import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { useState, useRef, useEffect } from 'react';
import { ResponsiveContainer } from 'recharts';
import {
    Trash,
    ChartBar,
    CaretDown,
    ChartLine as LineChartIcon,
    ChartPie as PieChartIcon,
    ChartLine as AreaChartIcon,
    DownloadSimple,
    ArrowsOut,
    ArrowsIn,
    Lightbulb,
    FileImage,
    FileText,
    Pulse,
} from '@phosphor-icons/react/dist/ssr';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';
import { toSpreadsheetText } from '@/features/data-verifier/lib/table';
import { exportChartPng, toFileName } from '../lib/export-chart';
import type { ChartConfig, ChartType, PivotConfig } from '../types';
import { CHART_COLORS, FILTER_OPERATOR_LABELS } from '../constants';
import { renderChart } from './chart-render';

// ─── Chart Type Icon Map ───────────────────────────────────
export const CHART_TYPE_ICONS: Record<ChartType, PhosphorIcon> = {
    line: LineChartIcon,
    bar: ChartBar,
    area: AreaChartIcon,
    pie: PieChartIcon,
    scatter: Pulse,
};

// ─── Chart Card ────────────────────────────────────────────
export function ChartCard({
    id,
    config,
    pivot,
    onTypeChange,
    index = 0,
    onRemove,
}: {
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
            await exportChartPng(
                chartRef.current,
                config.title,
                config.series.map((s, i) => ({ name: s.name, color: CHART_COLORS[i % CHART_COLORS.length] })),
            );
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
            className={`bg-surface border border-gray-100 flex flex-col transition-shadow ${isFullscreen ? 'w-full h-full rounded-none px-4 py-6' : 'rounded-xl shadow-soft hover:shadow-soft overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both'}`}
            style={!isFullscreen ? { animationDelay: `${index * 100}ms` } : {}}
            onMouseLeave={() => {
                setShowTypeSelector(false);
                setShowExportMenu(false);
            }}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-gray-700 truncate pr-2" title={config.title}>
                        {config.title}
                    </h3>
                    {pivot.filters && pivot.filters.length > 0 && (
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                            Filtered:{' '}
                            {pivot.filters
                                .map(
                                    (f) =>
                                        `${f.column} ${FILTER_OPERATOR_LABELS[f.operator].toLowerCase()} "${f.value}"`,
                                )
                                .join(', ')}
                        </p>
                    )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {/* Chart Type Selector */}
                    {config.allowedTypes.length > 1 && (
                        <div className="relative">
                            <button
                                onClick={() => setShowTypeSelector(!showTypeSelector)}
                                className="flex min-h-11 items-center gap-1 text-xs text-gray-400 hover:text-primary-600 transition-colors px-2 py-1.5 rounded-full hover:bg-primary-50"
                                title="Change chart type"
                                aria-label="Change chart type"
                                aria-expanded={showTypeSelector}
                            >
                                {(() => {
                                    const TypeIcon = CHART_TYPE_ICONS[currentType];
                                    return <TypeIcon weight="bold" className="w-4 h-4" />;
                                })()}
                                <CaretDown className="w-3 h-3" weight="bold" />
                            </button>
                            {showTypeSelector && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setShowTypeSelector(false)} />
                                    <div className="absolute right-0 top-full mt-1 bg-surface border border-gray-200 rounded-lg shadow-soft z-20 py-1 min-w-30">
                                        {config.allowedTypes.map((t) => {
                                            const TypeIcon = CHART_TYPE_ICONS[t];
                                            return (
                                                <button
                                                    key={t}
                                                    onClick={() => {
                                                        onTypeChange(id, t);
                                                        setShowTypeSelector(false);
                                                    }}
                                                    className={`w-full flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs capitalize hover:bg-gray-50 transition-colors ${
                                                        t === currentType
                                                            ? 'text-primary-600 font-medium bg-primary-50'
                                                            : 'text-gray-600'
                                                    }`}
                                                >
                                                    <TypeIcon weight="bold" className="w-3.5 h-3.5" />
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
                            className="flex items-center justify-center w-11 h-11 text-gray-500 hover:text-primary-600 transition-colors rounded-xl hover:bg-primary-50"
                            title="Export options"
                            aria-label="Export options"
                            aria-expanded={showExportMenu}
                        >
                            <DownloadSimple className="w-4 h-4" weight="bold" />
                        </button>
                        {showExportMenu && (
                            <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
                                <div className="absolute right-0 top-full mt-1 bg-surface border border-gray-200 rounded-lg shadow-soft z-20 py-1 min-w-35">
                                    <button
                                        onClick={() => {
                                            handleExportPNG();
                                            setShowExportMenu(false);
                                        }}
                                        className="w-full flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        <FileImage weight="bold" className="w-3.5 h-3.5 text-primary-700" />
                                        Save as PNG
                                    </button>
                                    <button
                                        onClick={() => {
                                            handleExportCSV();
                                            setShowExportMenu(false);
                                        }}
                                        className="w-full flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                                    >
                                        <FileText className="w-3.5 h-3.5 text-gray-500" weight="bold" />
                                        Export data (CSV)
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        className="flex items-center justify-center w-11 h-11 text-gray-500 hover:text-primary-600 transition-colors rounded-xl hover:bg-primary-50"
                        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    >
                        {isFullscreen ? (
                            <ArrowsIn className="w-4 h-4" weight="bold" />
                        ) : (
                            <ArrowsOut className="w-4 h-4" weight="bold" />
                        )}
                    </button>

                    {/* Remove Chart */}
                    <button
                        onClick={() => onRemove(id)}
                        className="flex items-center justify-center w-11 h-11 text-gray-500 hover:text-error-600 transition-colors rounded-xl hover:bg-error-50"
                        title="Remove chart"
                        aria-label="Remove chart"
                    >
                        <Trash className="w-4 h-4" weight="bold" />
                    </button>
                </div>
            </div>

            {/* Chart Area */}
            <div
                className={`px-3 pb-2 relative min-w-0 min-h-0 ${isFullscreen ? 'min-h-100 flex-1' : 'h-70'}`}
                ref={chartRef}
            >
                {config.data.length === 0 ? (
                    <p className="h-full flex items-center justify-center text-sm text-gray-500">
                        No rows match this chart.
                    </p>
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
                    <Lightbulb weight="bold" className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-600 leading-relaxed">{config.insight}</p>
                </div>
            )}
        </div>
    );

    if (isFullscreen) {
        return (
            <div className="fixed inset-0 z-50 bg-surface flex flex-col overflow-auto p-4 sm:p-8">{cardContent}</div>
        );
    }

    return cardContent;
}
