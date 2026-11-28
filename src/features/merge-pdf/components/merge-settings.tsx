"use client"

import { Sliders, DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { PageSizeMode, StandardPageSize, PAGE_SIZE_OPTIONS } from "../types"

interface MergeSettingsProps {
    outputFilename: string
    setOutputFilename: (value: string) => void
    pageMode: PageSizeMode
    setPageMode: (value: PageSizeMode) => void
    standardSize: StandardPageSize
    setStandardSize: (value: StandardPageSize) => void
    error: string | null
    pdfFilesCount: number
    isProcessing: boolean
    isLoading: boolean
    onMerge: () => void
}

export function MergeSettings({
    outputFilename,
    setOutputFilename,
    pageMode,
    setPageMode,
    standardSize,
    setStandardSize,
    error,
    pdfFilesCount,
    isProcessing,
    isLoading,
    onMerge
}: MergeSettingsProps) {
    return (
        <div className="panel space-y-5 p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                <Sliders className="w-5 h-5 text-primary"  weight="duotone"/>
                <h2 className="font-semibold text-ink">Settings</h2>
            </div>

            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="merge-filename" className="text-xs font-semibold text-gray-600">Output filename</Label>
                    <div className="flex items-center gap-1">
                        <input
                            id="merge-filename"
                            type="text"
                            value={outputFilename}
                            onChange={(e) => setOutputFilename(e.target.value)}
                            placeholder="merged"
                            className="field flex-1 text-sm"
                        />
                        <span className="text-sm text-gray-500">.pdf</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <Label className="text-xs font-semibold text-gray-600">Page size</Label>
                    <div className="space-y-2">
                        <label className={cn(
                            "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                            pageMode === "default"
                                ? "border-primary bg-primary-50"
                                : "border-gray-200 hover:border-gray-300"
                        )}>
                            <input
                                type="radio"
                                name="pageMode"
                                value="default"
                                checked={pageMode === "default"}
                                onChange={() => setPageMode("default")}
                                className="w-4 h-4 mt-0.5 accent-primary"
                            />
                            <div>
                                <p className="font-medium text-sm text-ink">Keep original</p>
                                <p className="text-xs text-gray-600">Preserve original dimensions</p>
                            </div>
                        </label>
                        <label className={cn(
                            "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                            pageMode === "standard"
                                ? "border-primary bg-primary-50"
                                : "border-gray-200 hover:border-gray-300"
                        )}>
                            <input
                                type="radio"
                                name="pageMode"
                                value="standard"
                                checked={pageMode === "standard"}
                                onChange={() => setPageMode("standard")}
                                className="w-4 h-4 mt-0.5 accent-primary"
                            />
                            <div>
                                <p className="font-medium text-sm text-ink">Standardize</p>
                                <p className="text-xs text-gray-600">Fit every page onto the same portrait sheet</p>
                            </div>
                        </label>
                    </div>
                </div>

                {pageMode === "standard" && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                    >
                        <Label htmlFor="merge-target-size" className="text-xs font-semibold text-gray-600">Target size</Label>
                        <select
                            id="merge-target-size"
                            value={standardSize}
                            onChange={(e) => {
                                const next = PAGE_SIZE_OPTIONS.find((option) => option.value === e.target.value)
                                if (next) setStandardSize(next.value)
                            }}
                            className="field text-sm"
                        >
                            {PAGE_SIZE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </motion.div>
                )}
            </div>

            {error && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-100">
                    <p className="text-sm text-red-600">{error}</p>
                </div>
            )}

            <div className="pt-4 border-t border-gray-200 space-y-3">
                <Button
                    className="w-full h-12 cursor-pointer"
                    size="lg"
                    onClick={onMerge}
                    disabled={pdfFilesCount < 2 || isProcessing || isLoading}
                >
                    {isProcessing ? (
                        <>
                            <SpinnerGap className="mr-2 h-5 w-5 animate-spin" />
                            Merging...
                        </>
                    ) : isLoading ? (
                        <>
                            <SpinnerGap className="mr-2 h-5 w-5 animate-spin" />
                            Reading files...
                        </>
                    ) : (
                        <>
                            <DownloadSimple className="mr-2 h-5 w-5"  weight="duotone"/>
                            Merge PDF
                        </>
                    )}
                </Button>
                {pdfFilesCount === 1 && (
                    <p className="text-center text-xs text-gray-600">
                        Add at least 2 PDFs to merge
                    </p>
                )}
            </div>

            <div className="space-y-2 border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-600 leading-relaxed">
                    <span className="font-semibold text-gray-600">Tips:</span>
                </p>
                <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                    <li>Drag cards to reorder</li>
                    <li>Click rotate button to rotate pages</li>
                    <li>Form fields keep their values but may not stay editable</li>
                </ul>
            </div>
        </div>
    )
}
