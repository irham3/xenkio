'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import { Sliders, FileImage, DownloadSimple, Archive, SpinnerGap, Trash } from '@phosphor-icons/react/dist/ssr';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { ConversionOptions, StandardPageSize, ImageFile, MarginSize, Orientation } from '../types';

const PAGE_SIZE_OPTIONS: { value: StandardPageSize; label: string }[] = [
    { value: 'A4', label: 'A4 (210 × 297 mm)' },
    { value: 'LETTER', label: 'Letter (8.5 × 11 in)' },
    { value: 'LEGAL', label: 'Legal (8.5 × 14 in)' },
];

const ORIENTATION_OPTIONS: { value: Orientation; label: string; shape: string | null }[] = [
    { value: 'auto', label: 'Auto', shape: null },
    { value: 'portrait', label: 'Portrait', shape: 'w-3 h-4' },
    { value: 'landscape', label: 'Landscape', shape: 'w-4 h-3' },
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
    onReset: () => void;
    onConvert: () => void;
    isProcessing: boolean;
    isLoading: boolean;
}

export function ImageSettings({
    images,
    options,
    onOptionsChange,
    onReset,
    onConvert,
    isProcessing,
    isLoading,
}: ImageSettingsProps) {
    const updateOption = <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => {
        onOptionsChange({ ...options, [key]: value });
    };

    const totalSize = images.reduce((acc, img) => acc + img.size, 0);

    return (
        <div className="panel h-fit space-y-5 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:col-span-1">
            <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                <Sliders className="w-5 h-5 text-brand" weight="duotone" />
                <h2 className="font-semibold text-ink">Settings</h2>
            </div>

            {/* File Info */}
            <div className="space-y-1 rounded-xl bg-washi-deep p-3">
                <div className="flex items-center gap-2 text-ink">
                    <FileImage className="w-4 h-4 text-brand" />
                    <span className="text-sm font-medium truncate">
                        {images.length === 1 ? images[0].name : 'Multiple images'}
                    </span>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs text-gray-600">
                    <span>
                        {images.length} Image{images.length !== 1 && 's'}
                    </span>
                    <span>{formatSize(totalSize)}</span>
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                    <Label className="text-xs font-semibold text-gray-600">Page options</Label>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onReset}
                        disabled={isProcessing}
                        aria-label="Remove all images"
                        className="size-11 text-gray-500 hover:text-error-600 hover:bg-error-50 cursor-pointer"
                        title="Remove all images"
                    >
                        <Trash className="w-3.5 h-3.5" weight="duotone" />
                    </Button>
                </div>

                {/* Page Size Mode */}
                <div className="space-y-2">
                    <label
                        className={cn(
                            'flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors hover:border-gray-300',
                            options.pageMode === 'original' ? 'border-primary bg-primary-50' : 'border-gray-200',
                        )}
                    >
                        <input
                            type="radio"
                            name="pageMode"
                            value="original"
                            checked={options.pageMode === 'original'}
                            onChange={() => updateOption('pageMode', 'original')}
                            className="w-4 h-4 mt-0.5 accent-primary cursor-pointer"
                        />
                        <div>
                            <p className="font-medium text-sm text-ink">Match image size</p>
                        </div>
                    </label>

                    <label
                        className={cn(
                            'flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors hover:border-gray-300',
                            options.pageMode === 'standard' ? 'border-primary bg-primary-50' : 'border-gray-200',
                        )}
                    >
                        <input
                            type="radio"
                            name="pageMode"
                            value="standard"
                            checked={options.pageMode === 'standard'}
                            onChange={() => updateOption('pageMode', 'standard')}
                            className="w-4 h-4 mt-0.5 accent-primary cursor-pointer"
                        />
                        <div>
                            <p className="font-medium text-sm text-ink">Standard paper size</p>
                        </div>
                    </label>
                </div>

                {/* Standard Size & Orientation */}
                {options.pageMode === 'standard' && (
                    <div className="space-y-3 pt-2 pl-2 border-l-2 border-primary-100 ml-2">
                        <div className="space-y-1">
                            <Label htmlFor="image-pdf-paper" className="text-xs font-medium text-gray-600">
                                Paper size
                            </Label>
                            <select
                                id="image-pdf-paper"
                                value={options.standardSize}
                                onChange={(e) => {
                                    const next = PAGE_SIZE_OPTIONS.find((opt) => opt.value === e.target.value);
                                    if (next) updateOption('standardSize', next.value);
                                }}
                                className="field cursor-pointer text-sm"
                            >
                                {PAGE_SIZE_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <p className="text-xs font-medium text-gray-600">Orientation</p>
                            <div role="group" aria-label="Orientation" className="grid grid-cols-3 gap-2">
                                {ORIENTATION_OPTIONS.map(({ value, label, shape }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={options.orientation === value}
                                        onClick={() => updateOption('orientation', value)}
                                        className={cn(
                                            'flex min-h-14 flex-col items-center justify-end gap-1 p-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer',
                                            options.orientation === value
                                                ? 'border-primary bg-primary-50 text-brand'
                                                : 'border-gray-200 hover:border-gray-300 text-gray-600 hover:bg-gray-50',
                                        )}
                                    >
                                        {shape && (
                                            <span className={cn('border-2 border-current rounded-[1px]', shape)} />
                                        )}
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="image-pdf-margin" className="text-xs font-medium text-gray-600">
                                Margin
                            </Label>
                            <select
                                id="image-pdf-margin"
                                value={options.margin}
                                onChange={(e) => {
                                    const next = MARGIN_OPTIONS.find((opt) => opt.value === e.target.value);
                                    if (next) updateOption('margin', next.value);
                                }}
                                className="field cursor-pointer text-sm"
                            >
                                {MARGIN_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                <div className="pt-4 border-t border-gray-200 space-y-2">
                    <Label className="text-xs font-semibold text-gray-600">Output</Label>
                    <div className="space-y-2">
                        <label className="flex items-center gap-3 cursor-pointer min-h-11 rounded-xl p-2 hover:bg-washi-deep">
                            <input
                                type="radio"
                                name="outputMode"
                                value="single"
                                checked={options.outputMode === 'single'}
                                onChange={() => updateOption('outputMode', 'single')}
                                className="w-4 h-4 accent-primary cursor-pointer"
                            />
                            <span className="text-sm font-medium text-gray-700">Merge all into one PDF</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer min-h-11 rounded-xl p-2 hover:bg-washi-deep">
                            <input
                                type="radio"
                                name="outputMode"
                                value="multiple"
                                checked={options.outputMode === 'multiple'}
                                onChange={() => updateOption('outputMode', 'multiple')}
                                className="w-4 h-4 accent-primary cursor-pointer"
                            />
                            <span className="text-sm font-medium text-gray-700">Separate PDF for each image</span>
                        </label>
                    </div>
                </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
                <Button
                    className="w-full h-12 cursor-pointer"
                    size="lg"
                    onClick={onConvert}
                    disabled={isProcessing || isLoading || images.length === 0}
                >
                    {isProcessing ? (
                        <>
                            <SpinnerGap className="mr-2 h-5 w-5 animate-spin" />
                            Converting...
                        </>
                    ) : (
                        <>
                            {options.outputMode === 'single' ? (
                                <DownloadSimple className="mr-2 h-5 w-5" weight="duotone" />
                            ) : (
                                <Archive className="mr-2 h-5 w-5" />
                            )}
                            Convert and download
                        </>
                    )}
                </Button>
            </div>
        </div>
    );
}
