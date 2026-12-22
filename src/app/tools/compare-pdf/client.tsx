'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FoldBody } from '@/components/shared/fold';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles } from '@/components/tools/start-sheet';
import { Progress } from '@/components/ui/progress';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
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
    } = usePdfCompare();

    // Either side can be swapped from the result; the other one stays.
    const single = { accept: { 'application/pdf': ['.pdf'] }, multiple: false } as const;
    const dropzoneA = useDropzone({ ...single, onDrop: ([file]: File[]) => file && loadPdf(file, 'a') });
    const dropzoneB = useDropzone({ ...single, onDrop: ([file]: File[]) => file && loadPdf(file, 'b') });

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
                    >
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

                        <FoldBody open={isComparing}>
                            <div className="max-w-3xl space-y-2 pt-4">
                                <p className="font-medium text-ink">Comparing PDFs: {progress}%</p>
                                <Progress value={progress} aria-label="Comparison progress" aria-valuenow={progress} />
                            </div>
                        </FoldBody>

                        {error && (
                            <div className="mt-4 max-w-3xl">
                                <ErrorSlip>{error}</ErrorSlip>
                            </div>
                        )}
                    </motion.div>
                ) : (
                    <motion.div
                        key="results"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_17rem]"
                    >
                        <div className="min-w-0 space-y-4">
                            {currentDiffPage && (
                                <p className="text-lg text-ink">
                                    Page {currentPage} of {maxPages} ({changedPages} with differences):{' '}
                                    <span
                                        className={
                                            currentDiffPage.onlyIn !== null || currentDiffPage.diffPercentage > 0
                                                ? 'font-semibold text-error-600'
                                                : 'font-semibold text-success-700'
                                        }
                                    >
                                        {currentDiffPage.onlyIn !== null
                                            ? `only in version ${currentDiffPage.onlyIn.toUpperCase()}`
                                            : currentDiffPage.diffPercentage === 0
                                              ? 'no visible differences'
                                              : `${currentDiffPage.diffPercentage.toFixed(2)}% changed`}
                                    </span>
                                </p>
                            )}

                            <ComparisonView
                                viewMode={viewMode}
                                opacity={opacity}
                                currentPage={currentPage}
                                diffPage={currentDiffPage}
                                getRenderedPage={getRenderedPage}
                            />
                        </div>

                        <div className="space-y-4">
                            <CompareControls
                                viewMode={viewMode}
                                onViewModeChange={setViewMode}
                                opacity={opacity}
                                onOpacityChange={setOpacity}
                                currentPage={currentPage}
                                maxPages={maxPages}
                                onPageChange={setCurrentPage}
                            />

                            {result && result.pages.length > 1 && (
                                <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                                    <p className="font-medium text-ink">All pages. Red ones differ</p>
                                    <div className="flex flex-wrap gap-2">
                                        {result.pages.map((p) => {
                                            const label = p.onlyIn
                                                ? `Page ${p.pageNumber}, only in version ${p.onlyIn.toUpperCase()}`
                                                : `Page ${p.pageNumber}, ${p.diffPercentage.toFixed(2)}% changed`;
                                            return (
                                                <button
                                                    key={p.pageNumber}
                                                    type="button"
                                                    onClick={() => setCurrentPage(p.pageNumber)}
                                                    title={label}
                                                    aria-label={label}
                                                    aria-current={p.pageNumber === currentPage ? 'page' : undefined}
                                                    className={cn(
                                                        'size-11 font-semibold tabular-nums',
                                                        p.onlyIn !== null || p.diffPercentage > 0
                                                            ? 'text-error-600'
                                                            : 'text-ink',
                                                        p.pageNumber === currentPage && 'border-b-4 border-current',
                                                    )}
                                                >
                                                    {p.pageNumber}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                                <AddFiles dropzone={dropzoneA} label="Choose another original" />
                                <AddFiles dropzone={dropzoneB} label="Choose another changed PDF" />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
