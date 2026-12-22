'use client';

import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { FoldBody } from '@/components/shared/fold';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { PageSizeMode, StandardPageSize, PAGE_SIZE_OPTIONS } from '../types';

interface MergeSettingsProps {
    outputFilename: string;
    setOutputFilename: (value: string) => void;
    pageMode: PageSizeMode;
    setPageMode: (value: PageSizeMode) => void;
    standardSize: StandardPageSize;
    setStandardSize: (value: StandardPageSize) => void;
    error: string | null;
    pdfFilesCount: number;
    isProcessing: boolean;
    isLoading: boolean;
    onMerge: () => void;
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
    onMerge,
}: MergeSettingsProps) {
    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <label htmlFor="merge-filename" className="block text-xl font-semibold text-ink">
                    File name
                </label>
                <div className="flex items-center gap-2">
                    <input
                        id="merge-filename"
                        type="text"
                        value={outputFilename}
                        onChange={(e) => setOutputFilename(e.target.value)}
                        placeholder="merged"
                        className="field min-w-0 flex-1"
                    />
                    <span className="text-gray-600">.pdf</span>
                </div>
            </div>

            <section className="space-y-2 border-t border-dashed border-gray-300 pt-4">
                <h2 className="text-xl font-semibold text-ink">Page size</h2>
                <Choices
                    legend="Page size"
                    name="pageMode"
                    value={pageMode}
                    options={[
                        { value: 'default', label: 'Keep original' },
                        { value: 'standard', label: 'One size' },
                    ]}
                    onChange={setPageMode}
                />
                <FoldBody open={pageMode === 'standard'}>
                    <label htmlFor="merge-target-size" className="block pb-1 font-medium text-ink">
                        Fit every page onto this portrait size
                    </label>
                    <select
                        id="merge-target-size"
                        value={standardSize}
                        onChange={(e) => {
                            const next = PAGE_SIZE_OPTIONS.find((option) => option.value === e.target.value);
                            if (next) setStandardSize(next.value);
                        }}
                        className="field w-full"
                    >
                        {PAGE_SIZE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </FoldBody>
                <p className="text-[0.9375rem] text-gray-600">
                    Form fields keep their values but may not stay editable
                </p>
            </section>

            <div className="space-y-2 border-t border-dashed border-gray-300 pt-5">
                {error && <ErrorSlip>{error}</ErrorSlip>}
                <button
                    type="button"
                    className="btn-primary min-h-12 w-full"
                    onClick={onMerge}
                    disabled={pdfFilesCount < 2 || isProcessing || isLoading}
                >
                    {isProcessing || isLoading ? (
                        <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />
                    ) : (
                        <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                    )}
                    {isProcessing ? 'Merging' : isLoading ? 'Reading files' : 'Merge PDF'}
                </button>
                {pdfFilesCount === 1 && <p className="text-gray-600">Add at least 2 PDFs to merge</p>}
            </div>
        </div>
    );
}
