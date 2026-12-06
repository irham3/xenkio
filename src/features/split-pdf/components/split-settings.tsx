'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { PdfFile, RangeOutput, SplitMode, SplitOptions } from '../types';
import { formatPageRanges, parsePageRanges } from '../lib/ranges';
import { PdfPageGrid } from './pdf-page-grid';
import { DownloadSimple, Files, Scissors, Trash, Sliders, SpinnerGap, FileText } from '@phosphor-icons/react/dist/ssr';

const UNIT_BYTES = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 };
type SizeUnit = keyof typeof UNIT_BYTES;

function isSizeUnit(value: string): value is SizeUnit {
    return value in UNIT_BYTES;
}

interface SplitSettingsProps {
    pdf: PdfFile;
    onReset: () => void;
    onSplit: (options: SplitOptions) => void;
    isProcessing: boolean;
    progress: number;
}

export function SplitSettings({ pdf, onReset, onSplit, isProcessing, progress }: SplitSettingsProps) {
    const [mode, setMode] = useState<SplitMode>('custom');
    const [ranges, setRanges] = useState('');
    const [output, setOutput] = useState<RangeOutput>('ranges');
    const [limitSize, setLimitSize] = useState<string>('');
    const [sizeUnit, setSizeUnit] = useState<SizeUnit>('MB');
    const [pageOrder, setPageOrder] = useState<number[]>(() => Array.from({ length: pdf.pageCount }, (_, i) => i + 1));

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

    const allPages = Array.from({ length: pdf.pageCount }, (_, i) => i + 1);
    const selectAll = () => setRanges(formatPageRanges(allPages));
    const selectEvery = (remainder: number) =>
        setRanges(formatPageRanges(allPages.filter((page) => page % 2 === remainder)));

    const handleSubmit = () => {
        if (!canSubmit) return;
        onSplit(mode === 'custom' ? { mode, ranges, output, pageOrder } : { mode, limitBytes, pageOrder });
    };

    const toggleOutput = (value: RangeOutput, checked: boolean) => setOutput(checked ? value : 'ranges');

    return (
        <div className="grid w-full grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: Preview Grid */}
            <div className="space-y-4 lg:col-span-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-ink">
                        {mode === 'custom' ? 'Select pages or enter a range' : 'PDF preview'}
                    </h2>
                    {mode === 'custom' && (
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={selectAll} className="cursor-pointer">
                                Select all
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setRanges('')} className="cursor-pointer">
                                Clear
                            </Button>
                        </div>
                    )}
                </div>

                <PdfPageGrid
                    pdf={pdf}
                    selectedPages={mode === 'custom' ? selectedPages : []}
                    selectable={mode === 'custom'}
                    onTogglePage={handleTogglePage}
                    pageOrder={pageOrder}
                    onReorder={setPageOrder}
                />
            </div>

            {/* Right: Gear Panel */}
            <div className="panel h-fit space-y-5 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:col-span-1">
                <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                    <Sliders className="w-5 h-5 text-brand" weight="duotone" />
                    <h2 className="font-semibold text-ink">Settings</h2>
                </div>

                <div className="space-y-1 rounded-xl bg-washi-deep p-3">
                    <div className="flex items-center gap-2 text-ink">
                        <FileText className="w-4 h-4 text-brand" weight="duotone" />
                        <span className="text-sm font-medium truncate" title={pdf.name}>
                            {pdf.name}
                        </span>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs text-gray-600">
                        <span>{pdf.pageCount} pages</span>
                        <span>{formatSize(pdf.size)}</span>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs font-semibold text-gray-600">Split mode</Label>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onReset}
                            disabled={isProcessing}
                            aria-label="Remove PDF"
                            className="size-11 text-gray-500 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                            title="Remove PDF"
                        >
                            <Trash className="w-3.5 h-3.5" weight="duotone" />
                        </Button>
                    </div>

                    <div className="space-y-2">
                        {/* Custom Mode */}
                        <label
                            className={cn(
                                'flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors hover:border-gray-300',
                                mode === 'custom' ? 'border-primary bg-primary-50' : 'border-gray-200',
                            )}
                        >
                            <input
                                type="radio"
                                name="splitMode"
                                value="custom"
                                checked={mode === 'custom'}
                                onChange={() => setMode('custom')}
                                className="w-4 h-4 mt-0.5 accent-primary cursor-pointer"
                            />
                            <div>
                                <div className="flex items-center gap-2">
                                    <Scissors className="w-4 h-4 text-gray-700" weight="duotone" />
                                    <p className="font-medium text-sm text-ink">Custom ranges</p>
                                </div>
                            </div>
                        </label>

                        {/* Fixed Size Mode (New) */}
                        <label
                            className={cn(
                                'flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors hover:border-gray-300',
                                mode === 'fixed_size' ? 'border-primary bg-primary-50' : 'border-gray-200',
                            )}
                        >
                            <input
                                type="radio"
                                name="splitMode"
                                value="fixed_size"
                                checked={mode === 'fixed_size'}
                                onChange={() => setMode('fixed_size')}
                                className="w-4 h-4 mt-0.5 accent-primary cursor-pointer"
                            />
                            <div>
                                <div className="flex items-center gap-2">
                                    <Files className="w-4 h-4 text-gray-700" />
                                    <p className="font-medium text-sm text-ink">Split by file size</p>
                                </div>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Custom Mode Controls */}
                {mode === 'custom' && (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="split-ranges" className="text-xs font-semibold text-gray-600">
                                Page ranges
                            </Label>
                            <Input
                                id="split-ranges"
                                placeholder="e.g. 1-5, 8, 11-"
                                value={ranges}
                                onChange={(e) => setRanges(e.target.value)}
                                aria-invalid={rangeError !== null}
                                aria-describedby="split-ranges-help"
                                className={cn(rangeError && 'border-error-500')}
                            />
                            <p
                                id="split-ranges-help"
                                className={cn('text-xs', rangeError ? 'text-error-600' : 'text-gray-600')}
                            >
                                {rangeError ?? 'Drag pages in the preview to reorder the output'}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-600">Quick select</Label>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => selectEvery(1)}
                                    className="h-11 cursor-pointer"
                                >
                                    Odd
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => selectEvery(0)}
                                    disabled={pdf.pageCount < 2}
                                    className="h-11 cursor-pointer"
                                >
                                    Even
                                </Button>
                                <Button variant="outline" size="sm" onClick={selectAll} className="h-11 cursor-pointer">
                                    All
                                </Button>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-gray-200 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer min-h-11 p-2 hover:bg-washi-deep rounded-xl">
                                <input
                                    type="checkbox"
                                    checked={output === 'merged'}
                                    onChange={(e) => toggleOutput('merged', e.target.checked)}
                                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                                />
                                <span className="text-sm font-medium text-gray-700">
                                    Merge all ranges into one PDF file
                                </span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer min-h-11 p-2 hover:bg-washi-deep rounded-xl">
                                <input
                                    type="checkbox"
                                    checked={output === 'pages'}
                                    onChange={(e) => toggleOutput('pages', e.target.checked)}
                                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                                />
                                <span className="text-sm font-medium text-gray-700">
                                    Each page into a separate PDF file
                                </span>
                            </label>

                            {output === 'ranges' && (
                                <p className="text-xs text-gray-600 pl-8 pt-1 border-t border-gray-200">
                                    Each range becomes its own PDF
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Fixed Size Controls */}
                {mode === 'fixed_size' && (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="split-size" className="text-xs font-semibold text-gray-600">
                                Max size per file
                            </Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    id="split-size"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    placeholder="e.g. 5"
                                    value={limitSize}
                                    onChange={(e) => setLimitSize(e.target.value)}
                                    className="flex-1"
                                />
                                <select
                                    value={sizeUnit}
                                    onChange={(e) => {
                                        if (isSizeUnit(e.target.value)) setSizeUnit(e.target.value);
                                    }}
                                    aria-label="Size unit"
                                    className="field w-24 text-sm font-medium"
                                >
                                    <option value="KB">KB</option>
                                    <option value="MB">MB</option>
                                    <option value="GB">GB</option>
                                </select>
                            </div>
                            <p className="text-xs text-gray-600">A page larger than the limit gets its own file</p>
                        </div>
                    </div>
                )}

                <div className="pt-4 border-t border-gray-200 space-y-3">
                    <Button
                        size="lg"
                        className="w-full h-12"
                        onClick={handleSubmit}
                        disabled={isProcessing || !canSubmit}
                    >
                        {isProcessing ? (
                            <>
                                <SpinnerGap className="mr-2 h-5 w-5 animate-spin" />
                                Processing... {progress}%
                            </>
                        ) : (
                            <>
                                <DownloadSimple className="mr-2 h-5 w-5" weight="duotone" />
                                Split PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
