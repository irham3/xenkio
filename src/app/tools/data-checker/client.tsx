'use client';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { FileImport, useFileImport } from '@/features/data-verifier/components/file-import';
import { useDataChecker } from '@/features/data-checker/hooks/use-data-checker';
import { ReviewCard } from '@/features/data-checker/components/review-card';
import { ItemList } from '@/features/data-checker/components/item-list';
import { ProgressOverview } from '@/features/data-checker/components/progress-overview';
import { SAMPLE_DATA } from '@/features/data-checker/constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Trash, DownloadSimple, FileXls, ArrowCounterClockwise, ClipboardText, FileText, Lightning, List, CaretRight, CheckCircle, XCircle, Confetti, Pencil, Clock } from '@phosphor-icons/react/dist/ssr';

export default function DataCheckerClient() {
    const {
        state,
        stats,
        currentRow,
        nextRow,
        loadData,
        markCurrentValid,
        markCurrentInvalid,
        markRemainingAsValid,
        setRowStatus,
        goToIndex,
        goToNext,
        goToPrev,
        goToNextUnchecked,
        resetAll,
        clearAll,
        updateRowValue,
        undo,
        exportAsCSV,
    } = useDataChecker();

    const [textInput, setTextInput] = useState('');
    const [showList, setShowList] = useState(false);
    const [forceReview, setForceReview] = useState(false);
    const [hasHeader, setHasHeader] = useState(false);
    const fileImport = useFileImport((text, isTabular) => {
        setTextInput(text);
        setHasHeader(isTabular);
    });

    const hasData = state.rows.length > 0;
    const isAllChecked = hasData && stats.progress === 100;
    const showSummary = isAllChecked && !forceReview;

    const longestItems = useMemo(() => {
        if (!isAllChecked) return [];
        return [...state.rows]
            .filter(r => (r.timeSpentMs || 0) > 0)
            .sort((a, b) => (b.timeSpentMs || 0) - (a.timeSpentMs || 0))
            .slice(0, 3);
    }, [state.rows, isAllChecked]);

    const startReview = (input: string, header: boolean) => {
        if (!loadData(input, header)) {
            toast.error(header ? 'Add at least one data row below the header row.' : 'Enter at least one item.');
            return;
        }
        setForceReview(false);
    };

    const handleLoadSample = () => {
        setTextInput(SAMPLE_DATA);
        setHasHeader(false);
        startReview(SAMPLE_DATA, false);
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setTextInput(text);
        } catch {
            toast.error('Clipboard access was blocked. Paste into the box with Ctrl+V or Cmd+V.');
        }
    };

    const handleExportCSV = () => {
        const csv = exportAsCSV();
        const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `data-check-results-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleClearAll = () => {
        if (!window.confirm('Delete this data and all review progress?')) return;
        clearAll();
        setTextInput('');
    };

    return (
        <div className="w-full space-y-0">
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
                <>
                    {/* Toolbar (only when data is loaded) */}
                    {hasData && (
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100 bg-gray-50/50">
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    onClick={() => setShowList(!showList)}
                                    aria-expanded={showList}
                                    className={cn(
                                        'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all border',
                                        showList
                                            ? 'bg-primary-50 text-primary-700 border-primary-200'
                                            : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                                    )}
                                >
                                    <List className="w-3.5 h-3.5"  weight="duotone"/>
                                    All Items
                                    <CaretRight className={cn("w-3 h-3 transition-transform", showList && "rotate-90")}  weight="duotone"/>
                                </button>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={resetAll}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-all"
                                >
                                    <ArrowCounterClockwise className="w-3.5 h-3.5"  weight="duotone"/>
                                    Reset
                                </button>
                                <button
                                    onClick={undo}
                                    disabled={state.history.length === 0}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <ArrowCounterClockwise className="w-3.5 h-3.5"  weight="duotone"/>
                                    Undo
                                </button>
                                {isAllChecked && !showSummary && (
                                    <button
                                        onClick={() => setForceReview(false)}
                                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                    >
                                        <CheckCircle className="w-3.5 h-3.5"  weight="duotone"/>
                                        Summary
                                    </button>
                                )}
                                <button
                                    onClick={handleExportCSV}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 rounded-lg hover:bg-primary-50 transition-all"
                                >
                                    <DownloadSimple className="w-3.5 h-3.5"  weight="duotone"/>
                                    Export CSV
                                </button>
                                <button
                                    onClick={handleClearAll}
                                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-all"
                                    title="Clear all data"
                                    aria-label="Clear all data"
                                >
                                    <Trash className="w-4 h-4"  weight="duotone"/>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Input Area (when no data loaded) */}
                    {!hasData && (
                        <div className="p-6">
                            <div className="space-y-4">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="data-input" className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                                        <FileXls className="w-4 h-4 text-primary-500"  weight="duotone"/>
                                        Enter Your Data
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handlePaste}
                                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-primary-600 hover:text-primary-700 rounded-md hover:bg-primary-50 transition-all"
                                        >
                                            <ClipboardText className="w-3 h-3"  weight="duotone"/>
                                            Paste
                                        </button>
                                        <FileImport controller={fileImport} />
                                    </div>
                                </div>

                                <p className="text-xs text-gray-500">
                                    {hasHeader ? 'Each row below the header becomes one item to check.' : 'Enter one item per line. Each line becomes one item to check.'}
                                </p>

                                <textarea
                                    id="data-input"
                                    value={textInput}
                                    onChange={(e) => setTextInput(e.target.value)}
                                    placeholder={`Enter data to validate, one per line:\n\nJohn Doe - john@example.com\nJane Smith - jane@mail.com\nBob Wilson - +62812345678\n...`}
                                    className="w-full min-h-55 p-4 text-[14px] font-mono leading-relaxed bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-white outline-none transition-all resize-y placeholder:text-gray-400"
                                />

                                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer w-fit">
                                    <input
                                        type="checkbox"
                                        checked={hasHeader}
                                        onChange={(e) => setHasHeader(e.target.checked)}
                                        className="w-4 h-4 accent-primary-600"
                                    />
                                    First row is a header (CSV, TSV or spreadsheet columns)
                                </label>

                                <div className="flex gap-3">
                                    <Button
                                        onClick={() => startReview(textInput, hasHeader)}
                                        disabled={!textInput.trim()}
                                        className="flex-1 bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-all h-12 text-base"
                                    >
                                        <Lightning className="w-4 h-4 mr-2"  weight="duotone"/>
                                        Start Checking
                                    </Button>
                                    <button
                                        onClick={handleLoadSample}
                                        className="px-5 h-12 text-sm font-medium text-gray-500 hover:text-gray-700 rounded-xl hover:bg-gray-100 border border-gray-200 transition-all"
                                    >
                                        Load Sample
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Data Loaded: Review Flow */}
                    {hasData && (
                        <div className="flex flex-col lg:flex-row">
                            {/* Item List Sidebar (toggleable) */}
                            {showList && (
                                <div className="lg:w-80 border-b lg:border-b-0 lg:border-r border-gray-100 p-4 bg-gray-50/30 animate-in slide-in-from-left-2 duration-200">
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                        All Items ({stats.total})
                                    </h3>
                                    <ItemList
                                        rows={state.rows}
                                        currentIndex={state.currentIndex}
                                        onGoToIndex={(idx) => {
                                            goToIndex(idx);
                                            if (isAllChecked) setForceReview(true);
                                        }}
                                        onSetRowStatus={setRowStatus}
                                    />
                                </div>
                            )}

                            {/* Main Review Area */}
                            <div className="flex-1 p-6">
                                {/* Progress */}
                                <div className="mb-6">
                                    <ProgressOverview stats={stats} />
                                </div>

                                {/* Completion Screen */}
                                {showSummary ? (
                                    <div className="flex flex-col items-center justify-center py-10 text-center animate-in fade-in zoom-in-95 duration-500">
                                        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                                            <Confetti className="w-10 h-10 text-emerald-500"  weight="duotone"/>
                                        </div>
                                        <h3 className="text-2xl font-bold text-gray-900 mb-2">All Done!</h3>
                                        <p className="text-sm text-gray-500 mb-8 max-w-75">
                                            You&apos;ve reviewed all {stats.total} items. Here&apos;s the summary:
                                        </p>

                                        {/* Summary Cards */}
                                        <div className="flex items-center gap-4 mb-8">
                                            <div className="flex flex-col items-center gap-1 px-6 py-4 bg-emerald-50 border border-emerald-200/60 rounded-xl">
                                                <CheckCircle className="w-6 h-6 text-emerald-500 mb-1"  weight="duotone"/>
                                                <span className="text-3xl font-bold text-emerald-700 tabular-nums">{stats.valid}</span>
                                                <span className="text-xs font-medium text-emerald-600/70">Valid</span>
                                            </div>
                                            <div className="flex flex-col items-center gap-1 px-6 py-4 bg-red-50 border border-red-200/60 rounded-xl">
                                                <XCircle className="w-6 h-6 text-red-500 mb-1"  weight="duotone"/>
                                                <span className="text-3xl font-bold text-red-700 tabular-nums">{stats.invalid}</span>
                                                <span className="text-xs font-medium text-red-600/70">Invalid</span>
                                            </div>
                                        </div>

                                        {/* Longest Items */}
                                        {longestItems.length > 0 && (
                                            <div className="w-full max-w-sm mb-8 text-left animate-in slide-in-from-bottom-2 duration-500 delay-150 fill-mode-both">
                                                <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-gray-400"  weight="duotone"/>
                                                    Longest Time Spent
                                                </h4>
                                                <div className="space-y-2">
                                                    {longestItems.map((item, idx) => (
                                                        <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-lg overflow-hidden">
                                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                                <span className="text-xs font-bold text-gray-400 w-4 shrink-0">{idx + 1}</span>
                                                                <span className="text-sm font-medium text-gray-700 truncate">{item.value}</span>
                                                            </div>
                                                            <span className="text-xs font-semibold text-gray-500 whitespace-nowrap ml-3 tabular-nums shrink-0">
                                                                {(item.timeSpentMs! / 1000).toFixed(1)}s
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Actions */}
                                        <div className="flex flex-col gap-3 w-full max-w-xs">
                                            <button
                                                onClick={handleExportCSV}
                                                className="w-full flex items-center justify-center gap-2 py-4 rounded-xl text-base font-bold bg-primary-600 hover:bg-primary-700 text-white shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.98]"
                                            >
                                                <DownloadSimple className="w-5 h-5"  weight="duotone"/>
                                                Export Results as CSV
                                            </button>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setForceReview(true)}
                                                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-all"
                                                >
                                                    <Pencil className="w-4 h-4"  weight="duotone"/>
                                                    Edit Items
                                                </button>
                                                <button
                                                    onClick={resetAll}
                                                    className="flex-2 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all"
                                                >
                                                    <ArrowCounterClockwise className="w-4 h-4"  weight="duotone"/>
                                                    Review Again
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Review Card */
                                    <ReviewCard
                                        key={currentRow?.id}
                                        currentRow={currentRow}
                                        headers={state.headers}
                                        nextRow={nextRow}
                                        currentIndex={state.currentIndex}
                                        stats={stats}
                                        onMarkValid={markCurrentValid}
                                        onMarkInvalid={markCurrentInvalid}
                                        onGoToNext={goToNext}
                                        onGoToPrev={goToPrev}
                                        onGoToNextUnchecked={goToNextUnchecked}
                                        onUpdateValue={(value, cells) => updateRowValue(state.currentIndex, value, cells)}
                                        onUndo={undo}
                                        canUndo={state.history.length > 0}
                                        onMarkRemainingAsValid={markRemainingAsValid}
                                    />
                                )}
                            </div>
                        </div>
                    )}

                    {/* Empty State */}
                    {!hasData && !textInput && (
                        <div className="p-8 border-t border-gray-100 bg-gray-50/30">
                            <div className="flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                    <FileText className="w-8 h-8 text-gray-400"  weight="duotone"/>
                                </div>
                                <h3 className="text-sm font-semibold text-gray-800 mb-1">Ready to Check</h3>
                                <p className="text-xs text-gray-500 max-w-75">
                                    Enter your data above — one item per line. Then review each item one by one,
                                    marking it as valid or invalid.
                                </p>
                            </div>
                        </div>
                    )}
                </>
            </div>
        </div>
    );
}
