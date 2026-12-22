'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CircleNotch, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { CompareViewMode } from '@/features/compare-pdf/types';
import { usePdfCompare } from '@/features/compare-pdf/hooks/use-pdf-compare';
import { PdfUploadPair } from '@/features/compare-pdf/components/pdf-upload-pair';
import { CompareControls } from '@/features/compare-pdf/components/compare-controls';
import { ComparisonView } from '@/features/compare-pdf/components/comparison-view';

export default function ComparePdfClient() {
    const [viewMode, setViewMode] = useState<CompareViewMode>('ghost');
    const [opacity, setOpacity] = useState(0.5);

    const {
        status,
        pdfA,
        pdfB,
        currentPage,
        setCurrentPage,
        result,
        error,
        progress,
        loadPdf,
        clearPdf,
        compare,
        getRenderedPage,
        reset,
    } = usePdfCompare();

    const isComparing = status === 'comparing';
    const isLoading = status === 'loading-a' || status === 'loading-b';
    const hasResult = status === 'complete' && result !== null;

    const maxPages = result?.totalPages ?? 0;
    const changedPages = result?.pages.filter((p) => p.onlyIn !== null || p.diffPercentage > 0).length ?? 0;

    const currentDiffPage = result ? (result.pages.find((p) => p.pageNumber === currentPage) ?? null) : null;

    return (
        <div className="w-full">
            <AnimatePresence mode="wait">
                {!hasResult ? (
                    <motion.div
                        key="upload"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={pdfA || pdfB ? 'mx-auto max-w-3xl' : undefined}
                    >
                        {/* Upload + Compare trigger */}
                        <div className={pdfA || pdfB ? 'panel p-5' : undefined}>
                            <PdfUploadPair
                                pdfA={pdfA}
                                pdfB={pdfB}
                                onSelectA={(f) => loadPdf(f, 'a')}
                                onSelectB={(f) => loadPdf(f, 'b')}
                                onClearA={() => clearPdf('a')}
                                onClearB={() => clearPdf('b')}
                                disabled={isLoading || isComparing}
                                onCompare={compare}
                                isComparing={isComparing}
                            />
                        </div>

                        {/* Progress */}
                        <AnimatePresence>
                            {isComparing && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="panel mt-4 p-5 flex flex-col items-center gap-3"
                                >
                                    <CircleNotch className="w-8 h-8 text-brand animate-spin" weight="bold" />
                                    <p className="text-sm font-medium text-gray-700">Comparing PDFs: {progress}%</p>
                                    <div
                                        role="progressbar"
                                        aria-label="Comparison progress"
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-valuenow={progress}
                                        className="w-full h-2 bg-washi-deep rounded-full overflow-hidden"
                                    >
                                        <motion.div
                                            className="h-full rounded-full bg-primary"
                                            style={{ width: `${progress}%` }}
                                            transition={{ duration: 0.2 }}
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Error */}
                        <AnimatePresence>
                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    role="alert"
                                    className="mt-4 flex items-center gap-3 p-4 bg-error-50 text-error-600 rounded-xl border border-error-500/30 text-sm"
                                >
                                    <WarningCircle className="w-5 h-5 shrink-0" weight="bold" />
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                ) : (
                    <motion.div
                        key="results"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-start gap-4 lg:flex-row"
                    >
                        {/* Main comparison canvas */}
                        <div className="panel w-full min-w-0 flex-1 overflow-auto p-4 sm:p-5">
                            {/* Summary banner */}
                            {currentDiffPage && (
                                <div className="mb-4 border-b border-gray-200 pb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                                    <span className="font-medium text-gray-700">
                                        Page {currentPage} of {maxPages}
                                        <span className="font-normal text-gray-600">
                                            {' '}
                                            ({changedPages} with differences)
                                        </span>
                                    </span>
                                    <span
                                        className={
                                            currentDiffPage.onlyIn !== null || currentDiffPage.diffPercentage > 5
                                                ? 'text-error-600 font-semibold'
                                                : currentDiffPage.diffPercentage > 0
                                                  ? 'text-amber-700 font-semibold'
                                                  : 'text-success-600 font-semibold'
                                        }
                                    >
                                        {currentDiffPage.onlyIn !== null
                                            ? `Only in version ${currentDiffPage.onlyIn.toUpperCase()}`
                                            : currentDiffPage.diffPercentage === 0
                                              ? 'No visible differences'
                                              : `${currentDiffPage.diffPercentage.toFixed(2)}% changed`}
                                    </span>
                                </div>
                            )}

                            <ComparisonView
                                viewMode={viewMode}
                                opacity={opacity}
                                currentPage={currentPage}
                                diffPage={currentDiffPage}
                                getRenderedPage={getRenderedPage}
                            />
                        </div>

                        {/* Sidebar controls */}
                        <div className="panel w-full shrink-0 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:w-70">
                            <h2 className="mb-4 font-semibold text-ink">Comparison settings</h2>
                            <CompareControls
                                viewMode={viewMode}
                                onViewModeChange={setViewMode}
                                opacity={opacity}
                                onOpacityChange={setOpacity}
                                currentPage={currentPage}
                                maxPages={maxPages}
                                onPageChange={setCurrentPage}
                                diffPercentage={currentDiffPage?.diffPercentage}
                                onReset={reset}
                            />

                            {/* Pages overview */}
                            {result && result.pages.length > 1 && (
                                <div className="mt-5 pt-5 border-t border-gray-200">
                                    <p className="text-xs font-semibold text-gray-600 mb-3">All pages</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {result.pages.map((p) => (
                                            <button
                                                key={p.pageNumber}
                                                type="button"
                                                onClick={() => setCurrentPage(p.pageNumber)}
                                                title={
                                                    p.onlyIn
                                                        ? `Page ${p.pageNumber}: only in version ${p.onlyIn.toUpperCase()}`
                                                        : `Page ${p.pageNumber}: ${p.diffPercentage.toFixed(2)}% changed`
                                                }
                                                aria-label={
                                                    p.onlyIn
                                                        ? `Page ${p.pageNumber}, only in version ${p.onlyIn.toUpperCase()}`
                                                        : `Page ${p.pageNumber}, ${p.diffPercentage.toFixed(2)}% changed`
                                                }
                                                aria-current={p.pageNumber === currentPage ? 'page' : undefined}
                                                className={`size-11 rounded-xl font-mono text-xs font-semibold transition-colors ${
                                                    p.pageNumber === currentPage
                                                        ? 'bg-solid text-white'
                                                        : p.onlyIn !== null || p.diffPercentage > 5
                                                          ? 'bg-error-50 text-error-600 hover:bg-error-50'
                                                          : p.diffPercentage > 0
                                                            ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                                            : 'bg-success-100 text-success-700 hover:bg-success-100'
                                                }`}
                                            >
                                                {p.pageNumber}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
