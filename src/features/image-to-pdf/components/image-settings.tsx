'use client';

import { SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Choices } from '@/components/tools/spread';
import { FoldBody } from '@/components/shared/fold';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { ConversionOptions, StandardPageSize, ImageFile, MarginSize, Orientation } from '../types';

const PAGE_SIZE_OPTIONS: { value: StandardPageSize; label: string }[] = [
    { value: 'A4', label: 'A4 (210 × 297 mm)' },
    { value: 'LETTER', label: 'Letter (8.5 × 11 in)' },
    { value: 'LEGAL', label: 'Legal (8.5 × 14 in)' },
];

const ORIENTATION_OPTIONS: { value: Orientation; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'portrait', label: 'Portrait' },
    { value: 'landscape', label: 'Landscape' },
];

const MARGIN_OPTIONS: { value: MarginSize; label: string }[] = [
    { value: 'none', label: 'None' },
    { value: 'small', label: 'Small' },
    { value: 'large', label: 'Large' },
];

interface ImageSettingsProps {
    images: ImageFile[];
    options: ConversionOptions;
    onOptionsChange: (options: ConversionOptions) => void;
    onConvert: () => void;
    isProcessing: boolean;
    isLoading: boolean;
}

export function ImageSettings({
    images,
    options,
    onOptionsChange,
    onConvert,
    isProcessing,
    isLoading,
}: ImageSettingsProps) {
    const updateOption = <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => {
        onOptionsChange({ ...options, [key]: value });
    };

    const totalSize = images.reduce((acc, img) => acc + img.size, 0);

    return (
        <div className="space-y-6">
            <p className="text-ink">
                <span className="text-xl font-semibold">
                    {images.length} {images.length === 1 ? 'image' : 'images'}
                </span>{' '}
                <span className="text-gray-600">{formatSize(totalSize)}</span>
            </p>

            <Choices<ConversionOptions['pageMode']>
                legend="Page size"
                showLegend
                name="pageMode"
                options={[
                    { value: 'original', label: 'Match image size' },
                    { value: 'standard', label: 'Standard paper size' },
                ]}
                value={options.pageMode}
                onChange={(value) => updateOption('pageMode', value)}
            />

            <FoldBody open={options.pageMode === 'standard'}>
                <div className="space-y-5">
                    <label className="block space-y-2">
                        <span className="block font-medium text-ink">Paper size</span>
                        <select
                            value={options.standardSize}
                            onChange={(e) => {
                                const next = PAGE_SIZE_OPTIONS.find((opt) => opt.value === e.target.value);
                                if (next) updateOption('standardSize', next.value);
                            }}
                            className="field w-full cursor-pointer"
                        >
                            {PAGE_SIZE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <Choices<Orientation>
                        legend="Orientation"
                        showLegend
                        name="image-pdf-orientation"
                        options={ORIENTATION_OPTIONS}
                        value={options.orientation}
                        onChange={(value) => updateOption('orientation', value)}
                    />
                    <label className="block space-y-2">
                        <span className="block font-medium text-ink">Margin</span>
                        <select
                            value={options.margin}
                            onChange={(e) => {
                                const next = MARGIN_OPTIONS.find((opt) => opt.value === e.target.value);
                                if (next) updateOption('margin', next.value);
                            }}
                            className="field w-full cursor-pointer"
                        >
                            {MARGIN_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
            </FoldBody>

            <Choices<ConversionOptions['outputMode']>
                legend="Output"
                showLegend
                name="outputMode"
                options={[
                    { value: 'single', label: 'Merge all into one PDF' },
                    { value: 'multiple', label: 'Separate PDF for each image' },
                ]}
                value={options.outputMode}
                onChange={(value) => updateOption('outputMode', value)}
            />

            <button
                type="button"
                className="btn-primary min-h-12 w-full"
                onClick={onConvert}
                disabled={isProcessing || isLoading || images.length === 0}
            >
                {isProcessing && <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />}
                {isProcessing ? 'Converting' : 'Convert and download'}
            </button>
        </div>
    );
}
