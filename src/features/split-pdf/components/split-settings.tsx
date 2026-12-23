'use client';

import { useState, useMemo, type ReactNode } from 'react';
import { FoldBody } from '@/components/shared/fold';
import { Choices } from '@/components/tools/spread';
import { cn } from '@/lib/utils';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { PageRotations, PdfFile, RangeOutput, SplitMode, SplitOptions } from '../types';
import { formatPageRanges, parsePageRanges } from '../lib/ranges';
import { PdfPageGrid } from './pdf-page-grid';
import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';

const UNIT_BYTES = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 };
type SizeUnit = keyof typeof UNIT_BYTES;

function isSizeUnit(value: string): value is SizeUnit {
    return value in UNIT_BYTES;
}

interface SplitSettingsProps {
    pdf: PdfFile;
    /** The way to another file, under the pages. */
    chooseAnother: ReactNode;
    onSplit: (options: SplitOptions) => void;
    isProcessing: boolean;
    progress: number;
}

export function SplitSettings({ pdf, chooseAnother, onSplit, isProcessing, progress }: SplitSettingsProps) {
    const [mode, setMode] = useState<SplitMode>('custom');
    const [ranges, setRanges] = useState('');
    const [output, setOutput] = useState<RangeOutput>('ranges');
    const [limitSize, setLimitSize] = useState<string>('');
    const [sizeUnit, setSizeUnit] = useState<SizeUnit>('MB');
    const [pageOrder, setPageOrder] = useState<number[]>(() => Array.from({ length: pdf.pageCount }, (_, i) => i + 1));

    const [rotations, setRotations] = useState<PageRotations>({});

    const parsed = useMemo(() => parsePageRanges(ranges, pdf.pageCount), [ranges, pdf.pageCount]);
    const selectedPages = useMemo(
        () => ('groups' in parsed ? Array.from(new Set(parsed.groups.flat())) : []),
        [parsed],
    );
    const rangeError = ranges && 'error' in parsed ? parsed.error : null;
    const limitBytes = Number(limitSize) * UNIT_BYTES[sizeUnit];
    const canSubmit = mode === 'custom' ? 'groups' in parsed : limitBytes > 0;

    const handleTogglePage = (pageNum: number) => {
        if (mode !== 'custom') return;
        const next = new Set(selectedPages);
        if (!next.delete(pageNum)) next.add(pageNum);
        setRanges(formatPageRanges(Array.from(next)));
    };

    const handleRotatePage = (pageNum: number) =>
        setRotations((prev) => ({ ...prev, [pageNum]: (prev[pageNum] ?? 0) + 90 }));

    const allPages = Array.from({ length: pdf.pageCount }, (_, i) => i + 1);
    const selectAll = () => setRanges(formatPageRanges(allPages));
    const selectEvery = (remainder: number) =>
        setRanges(formatPageRanges(allPages.filter((page) => page % 2 === remainder)));

    const handleSubmit = () => {
        if (!canSubmit) return;
        onSplit(
            mode === 'custom'
                ? { mode, ranges, output, pageOrder, rotations }
                : { mode, limitBytes, pageOrder, rotations },
        );
    };

    return (
        <div className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="tool-stage min-w-0 space-y-3">
                <h2 className="text-xl font-semibold break-words text-ink">{pdf.name}</h2>
                <p className="text-gray-700 tabular-nums">
                    {pdf.pageCount} {pdf.pageCount === 1 ? 'page' : 'pages'}, {formatSize(pdf.size)}.{' '}
                    {mode === 'custom' ? 'Press pages to pick them, drag to reorder' : 'Drag to reorder'}
                </p>
                <PdfPageGrid
                    pdf={pdf}
                    selectedPages={mode === 'custom' ? selectedPages : []}
                    selectable={mode === 'custom'}
                    onTogglePage={handleTogglePage}
                    pageOrder={pageOrder}
                    onReorder={setPageOrder}
                    rotations={rotations}
                    onRotatePage={handleRotatePage}
                />
                {chooseAnother}
            </div>

            <div className="tool-side space-y-4">
                <section className="space-y-2">
                    <h2 className="text-xl font-semibold text-ink">How to cut</h2>
                    <Choices
                        legend="Split mode"
                        name="splitMode"
                        value={mode}
                        options={[
                            { value: 'custom', label: 'Page ranges' },
                            { value: 'fixed_size', label: 'By file size' },
                        ]}
                        onChange={setMode}
                    />
                </section>

                <FoldBody open={mode === 'custom'}>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="split-ranges" className="block font-medium text-ink">
                                Page ranges
                            </label>
                            <input
                                id="split-ranges"
                                placeholder="e.g. 1-5, 8, 11-"
                                value={ranges}
                                onChange={(e) => setRanges(e.target.value)}
                                aria-invalid={rangeError !== null}
                                aria-describedby="split-ranges-help"
                                className={cn('field w-full', rangeError && 'border-error-500')}
                            />
                            <p
                                id="split-ranges-help"
                                className={cn('text-[0.9375rem]', rangeError ? 'text-error-600' : 'text-gray-600')}
                            >
                                {rangeError ?? 'A reversed range such as 5-3 keeps that order'}
                            </p>
                            <div className="flex flex-wrap gap-x-4">
                                <button type="button" onClick={selectAll} className="link-action">
                                    Select all
                                </button>
                                <button type="button" onClick={() => selectEvery(1)} className="link-action">
                                    Odd
                                </button>
                                <button
                                    type="button"
                                    onClick={() => selectEvery(0)}
                                    disabled={pdf.pageCount < 2}
                                    className="link-action"
                                >
                                    Even
                                </button>
                                <button type="button" onClick={() => setRanges('')} className="link-action">
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="border-t border-dashed border-gray-300 pt-4">
                            <Choices
                                legend="What to save"
                                showLegend
                                name="rangeOutput"
                                value={output}
                                options={[
                                    { value: 'ranges', label: 'A PDF per range' },
                                    { value: 'merged', label: 'One merged PDF' },
                                    { value: 'pages', label: 'A PDF per page' },
                                ]}
                                onChange={setOutput}
                                className="[&>div]:flex-col"
                            />
                        </div>
                    </div>
                </FoldBody>

                <FoldBody open={mode === 'fixed_size'}>
                    <div className="space-y-2">
                        <label htmlFor="split-size" className="block font-medium text-ink">
                            Max size per file
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                id="split-size"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="e.g. 5"
                                value={limitSize}
                                onChange={(e) => setLimitSize(e.target.value)}
                                className="field min-w-0 flex-1"
                            />
                            <select
                                value={sizeUnit}
                                onChange={(e) => {
                                    if (isSizeUnit(e.target.value)) setSizeUnit(e.target.value);
                                }}
                                aria-label="Size unit"
                                className="field w-24"
                            >
                                <option value="KB">KB</option>
                                <option value="MB">MB</option>
                                <option value="GB">GB</option>
                            </select>
                        </div>
                        <p className="text-[0.9375rem] text-gray-600">A page larger than the limit gets its own file</p>
                    </div>
                </FoldBody>

                <div className="tool-action border-t border-dashed border-gray-300 pt-5">
                    <button
                        type="button"
                        className="btn-primary min-h-12 w-full"
                        onClick={handleSubmit}
                        disabled={isProcessing || !canSubmit}
                    >
                        {isProcessing ? (
                            <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />
                        ) : (
                            <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                        )}
                        {isProcessing ? `Processing ${progress}%` : 'Split PDF'}
                    </button>
                </div>
            </div>
        </div>
    );
}
