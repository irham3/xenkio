'use client';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { FileImport, useFileImport } from '@/features/data-verifier/components/file-import';
import { useDataChecker } from '@/features/data-checker/hooks/use-data-checker';
import { ReviewCard } from '@/features/data-checker/components/review-card';
import { ItemList } from '@/features/data-checker/components/item-list';
import { ProgressOverview } from '@/features/data-checker/components/progress-overview';
import { SAMPLE_DATA } from '@/features/data-checker/constants';
import { Leaf, Spread } from '@/components/tools/spread';
import { Trash } from '@phosphor-icons/react/dist/ssr';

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
            .filter((r) => (r.timeSpentMs || 0) > 0)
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

    if (!hasData) {
        return (
            <Spread>
                <Leaf
                    title="Your list"
                    htmlFor="data-input"
                    actions={
                        <>
                            <button type="button" onClick={handlePaste} className="link-action">
                                Paste
                            </button>
                            <FileImport controller={fileImport} />
                        </>
                    }
                >
                    <textarea
                        id="data-input"
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder={`Enter data to validate, one per line:\n\nJohn Doe - john@example.com\nJane Smith - jane@mail.com\nBob Wilson - +62812345678\n...`}
                        spellCheck={false}
                        className="ruled"
                    />
                    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-ink">
                        <input
                            type="checkbox"
                            checked={hasHeader}
                            onChange={(e) => setHasHeader(e.target.checked)}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        First row is a header (CSV, TSV or spreadsheet columns)
                    </label>
                    <button
                        type="button"
                        onClick={() => startReview(textInput, hasHeader)}
                        disabled={!textInput.trim()}
                        className="btn-primary self-start"
                    >
                        Start checking
                    </button>
                </Leaf>
                <Leaf title="One record at a time">
                    <p className="text-gray-600">Each line comes up on its own slip. Stamp it valid or invalid</p>
                    <div className="theme-fixed relative my-4 -rotate-1 bg-[#fffdf6] px-5 pt-14 pb-5 text-xl font-semibold text-[#0a1a2a] shadow-lg">
                        <span className="absolute top-3 left-4 -rotate-6 rounded-lg border-[3px] border-double border-current px-3 text-[#17663a]">
                            Valid
                        </span>
                        Jane Smith - jane@mail.com
                    </div>
                    <button type="button" onClick={handleLoadSample} className="link-action self-start">
                        Use the sample
                    </button>
                </Leaf>
            </Spread>
        );
    }

    return (
        <div className="spread">
            <div className="spread-bar">
                <button
                    type="button"
                    onClick={() => setShowList(!showList)}
                    aria-expanded={showList}
                    className="link-action"
                >
                    {showList ? 'Hide all items' : 'All items'}
                </button>
                <button type="button" onClick={resetAll} className="link-action">
                    Reset
                </button>
                <button
                    type="button"
                    onClick={undo}
                    disabled={state.history.length === 0}
                    className="link-action disabled:opacity-40"
                >
                    Undo
                </button>
                {isAllChecked && !showSummary && (
                    <button type="button" onClick={() => setForceReview(false)} className="link-action">
                        Summary
                    </button>
                )}
                <button type="button" onClick={handleExportCSV} className="link-action">
                    Export CSV
                </button>
                <button
                    type="button"
                    onClick={handleClearAll}
                    className="ml-auto flex size-11 items-center justify-center rounded-full text-gray-600 hover:bg-error-50 hover:text-error-600"
                    title="Clear all data"
                    aria-label="Clear all data"
                >
                    <Trash className="size-5" weight="bold" />
                </button>
            </div>

            <div className="spread-pages">
                {showList && (
                    <Leaf title={`All items (${stats.total})`}>
                        <ItemList
                            rows={state.rows}
                            currentIndex={state.currentIndex}
                            onGoToIndex={(idx) => {
                                goToIndex(idx);
                                if (isAllChecked) setForceReview(true);
                            }}
                            onSetRowStatus={setRowStatus}
                        />
                    </Leaf>
                )}
                <div className={showList ? 'leaf gap-6' : 'leaf gap-6 min-[60rem]:col-span-2'}>
                    <ProgressOverview stats={stats} />
                    {showSummary ? (
                        <div className="max-w-2xl space-y-5">
                            <h3 className="text-2xl font-semibold text-ink">All done</h3>
                            <p className="text-lg text-ink">
                                All {stats.total} items reviewed: {stats.valid} valid, {stats.invalid} invalid
                            </p>
                            {longestItems.length > 0 && (
                                <div>
                                    <h4 className="font-semibold text-ink">Longest time spent</h4>
                                    <ol className="divide-y divide-dashed divide-gray-300">
                                        {longestItems.map((item) => (
                                            <li key={item.id} className="flex justify-between gap-3 py-2">
                                                <span className="min-w-0 truncate text-ink">{item.value}</span>
                                                <span className="shrink-0 text-gray-600 tabular-nums">
                                                    {(item.timeSpentMs! / 1000).toFixed(1)}s
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                                <button type="button" onClick={handleExportCSV} className="btn-primary">
                                    Export results as CSV
                                </button>
                                <button type="button" onClick={() => setForceReview(true)} className="link-action">
                                    Edit items
                                </button>
                                <button type="button" onClick={resetAll} className="link-action">
                                    Review again
                                </button>
                            </div>
                        </div>
                    ) : (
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
        </div>
    );
}
