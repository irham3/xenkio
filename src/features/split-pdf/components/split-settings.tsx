"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { formatSize } from "@/features/merge-pdf/lib/pdf-utils"
import { PdfFile, RangeOutput, SplitMode, SplitOptions } from "../types"
import { formatPageRanges, parsePageRanges } from "../lib/ranges"
import { PdfPageGrid } from "./pdf-page-grid"
import { DownloadSimple, Files, Scissors, Trash, Sliders, SpinnerGap, FileText } from '@phosphor-icons/react/dist/ssr';

const UNIT_BYTES = { KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }
type SizeUnit = keyof typeof UNIT_BYTES

function isSizeUnit(value: string): value is SizeUnit {
    return value in UNIT_BYTES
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
    const [ranges, setRanges] = useState("");
    const [output, setOutput] = useState<RangeOutput>('ranges');
    const [limitSize, setLimitSize] = useState<string>("");
    const [sizeUnit, setSizeUnit] = useState<SizeUnit>('MB');
    const [pageOrder, setPageOrder] = useState<number[]>(() =>
        Array.from({ length: pdf.pageCount }, (_, i) => i + 1)
    );

    const parsed = useMemo(() => parsePageRanges(ranges, pdf.pageCount), [ranges, pdf.pageCount]);
    const selectedPages = useMemo(
        () => ("groups" in parsed ? Array.from(new Set(parsed.groups.flat())) : []),
        [parsed]
    );
    const rangeError = ranges && "error" in parsed ? parsed.error : null;
    const limitBytes = Number(limitSize) * UNIT_BYTES[sizeUnit];
    const canSubmit = mode === 'custom' ? "groups" in parsed : limitBytes > 0;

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
        onSplit(mode === 'custom'
            ? { mode, ranges, output, pageOrder }
            : { mode, limitBytes, pageOrder });
    };

    const toggleOutput = (value: RangeOutput, checked: boolean) => setOutput(checked ? value : 'ranges');

    return (
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: Preview Grid */}
            <div className="space-y-4 lg:col-span-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-gray-900">
                        {mode === 'custom' ? "Select Pages or Enter Range" : "PDF Preview"}
                    </h2>
                    {mode === 'custom' && (
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={selectAll} className="cursor-pointer">Select All</Button>
                            <Button variant="ghost" size="sm" onClick={() => setRanges("")} className="cursor-pointer">Clear</Button>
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
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-5 sticky top-6 h-fit lg:col-span-1">
                <div className="flex items-center gap-2 pb-4 border-b border-gray-100">
                    <Sliders className="w-5 h-5 text-primary-600"  weight="duotone"/>
                    <h2 className="font-semibold">Settings</h2>
                </div>

                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
                    <div className="flex items-center gap-2 text-gray-900">
                        <FileText className="w-4 h-4 text-primary-500"  weight="duotone"/>
                        <span className="text-sm font-medium truncate" title={pdf.name}>{pdf.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                        <span>{pdf.pageCount} Pages</span>
                        <span>{formatSize(pdf.size)}</span>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Split Mode</Label>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onReset}
                            disabled={isProcessing}
                            aria-label="Remove PDF"
                            className="h-6 w-6 text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Remove PDF"
                        >
                            <Trash className="w-3.5 h-3.5"  weight="duotone"/>
                        </Button>
                    </div>

                    <div className="space-y-2">
                        {/* Custom Mode */}
                        <label className={cn(
                            "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all hover:border-gray-300",
                            mode === "custom"
                                ? "border-primary-200 bg-primary-50/50"
                                : "border-gray-200"
                        )}>
                            <input
                                type="radio"
                                name="splitMode"
                                value="custom"
                                checked={mode === "custom"}
                                onChange={() => setMode("custom")}
                                className="w-4 h-4 mt-0.5 text-primary-600 accent-primary-600 cursor-pointer"
                            />
                            <div>
                                <div className="flex items-center gap-2">
                                    <Scissors className="w-4 h-4 text-gray-700"  weight="duotone"/>
                                    <p className="font-medium text-sm text-gray-900">Custom Ranges</p>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">Select pages or define ranges</p>
                            </div>
                        </label>

                        {/* Fixed Size Mode (New) */}
                        <label className={cn(
                            "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all hover:border-gray-300",
                            mode === "fixed_size"
                                ? "border-primary-200 bg-primary-50/50"
                                : "border-gray-200"
                        )}>
                            <input
                                type="radio"
                                name="splitMode"
                                value="fixed_size"
                                checked={mode === "fixed_size"}
                                onChange={() => setMode("fixed_size")}
                                className="w-4 h-4 mt-0.5 text-primary-600 accent-primary-600 cursor-pointer"
                            />
                            <div>
                                <div className="flex items-center gap-2">
                                    <Files className="w-4 h-4 text-gray-700" />
                                    <p className="font-medium text-sm text-gray-900">Split by File Size</p>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">Split into chunk size limit</p>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Custom Mode Controls */}
                {mode === "custom" && (
                    <div className="space-y-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="space-y-2">
                            <Label htmlFor="split-ranges" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Page Ranges</Label>
                            <Input
                                id="split-ranges"
                                placeholder="e.g. 1-5, 8, 11-"
                                value={ranges}
                                onChange={(e) => setRanges(e.target.value)}
                                aria-invalid={rangeError !== null}
                                aria-describedby="split-ranges-help"
                                className={cn("bg-white focus:ring-primary-500", rangeError && "border-red-300 focus:ring-red-200")}
                            />
                            <p id="split-ranges-help" className={cn("text-xs", rangeError ? "text-red-500" : "text-gray-500")}>
                                {rangeError ?? "Drag pages in the preview to change their order in the output."}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Quick Select</Label>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => selectEvery(1)} className="text-xs h-8 cursor-pointer">Odd</Button>
                                <Button variant="outline" size="sm" onClick={() => selectEvery(0)} disabled={pdf.pageCount < 2} className="text-xs h-8 cursor-pointer">Even</Button>
                                <Button variant="outline" size="sm" onClick={selectAll} className="text-xs h-8 cursor-pointer">All</Button>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-gray-100 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 rounded-lg">
                                <input
                                    type="checkbox"
                                    checked={output === 'merged'}
                                    onChange={(e) => toggleOutput('merged', e.target.checked)}
                                    className="w-4 h-4 text-primary-600 accent-primary-600 rounded cursor-pointer"
                                />
                                <span className="text-sm font-medium text-gray-700">Merge all ranges into one PDF file</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 rounded-lg">
                                <input
                                    type="checkbox"
                                    checked={output === 'pages'}
                                    onChange={(e) => toggleOutput('pages', e.target.checked)}
                                    className="w-4 h-4 text-primary-600 accent-primary-600 rounded cursor-pointer"
                                />
                                <span className="text-sm font-medium text-gray-700">Each page into a separate PDF file</span>
                            </label>

                            <p className="text-xs text-gray-500 pl-8 pt-1 border-t border-gray-50">
                                {output === 'pages'
                                    ? "Every selected page will be saved as an individual PDF document."
                                    : output === 'merged'
                                        ? "Selected ranges will be combined into a single downloadable PDF."
                                        : "Each defined range will be saved as a separate PDF file."}
                            </p>
                        </div>
                    </div>
                )}

                {/* Fixed Size Controls */}
                {mode === "fixed_size" && (
                    <div className="space-y-4 animate-in slide-in-from-top-2 duration-200">
                        <div className="space-y-2">
                            <Label htmlFor="split-size" className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Max Size per File</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    id="split-size"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    placeholder="e.g. 5"
                                    value={limitSize}
                                    onChange={(e) => setLimitSize(e.target.value)}
                                    className="bg-white focus:ring-primary-500 flex-1"
                                />
                                <select
                                    value={sizeUnit}
                                    onChange={(e) => {
                                        if (isSizeUnit(e.target.value)) setSizeUnit(e.target.value)
                                    }}
                                    aria-label="Size unit"
                                    className="h-10 px-2 rounded-lg border border-gray-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary-500"
                                >
                                    <option value="KB">KB</option>
                                    <option value="MB">MB</option>
                                    <option value="GB">GB</option>
                                </select>
                            </div>
                            <p className="text-xs text-gray-500">
                                Each part stays within {limitSize || "X"} {sizeUnit}. A single page larger than that gets its own file.
                            </p>
                        </div>
                    </div>
                )}

                <div className="pt-4 border-t border-gray-100 space-y-3">
                    <Button
                        size="lg"
                        className="w-full h-12 bg-linear-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 shadow-lg shadow-primary-500/25 cursor-pointer"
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
                                <DownloadSimple className="mr-2 h-5 w-5"  weight="duotone"/>
                                Split PDF
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}
