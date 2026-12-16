'use client';

import { useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { UploadSimple, DownloadSimple, ArrowRight, ArrowCounterClockwise, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { BatchList } from '@/components/tools/batch-list';
import { PreviewDialog } from '@/components/tools/media-preview';
import { PdfCompare } from '@/components/tools/pdf-compare';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { usePDFCompressor } from '../hooks/use-pdf-compressor';
import { COMPRESSION_LEVELS, DEFAULT_SETTINGS, IMAGE_SIDE_CHOICES } from '../constants';
import { isCustom, resolveProfile } from '../lib/settings';
import { CompressionLevel, CompressionResult } from '../types';
import { cn } from '@/lib/utils';
import { StepHeading } from '@/components/tools/step-heading';

const LEVELS: CompressionLevel[] = ['low', 'medium', 'high'];

function savedLabel({ originalSize, compressedSize }: CompressionResult): string {
    const percent = ((originalSize - compressedSize) / originalSize) * 100;
    return percent < 1 ? '<1%' : `${Math.floor(percent)}%`;
}

const outputName = (file: File) => `compressed-${file.name}`;

export function PDFCompressor() {
    const {
        items,
        add,
        start,
        remove,
        retry,
        cancelOne,
        cancelAll,
        clear,
        isBusy,
        idleCount,
        done,
        settings,
        updateSettings,
    } = usePDFCompressor();
    const isProcessing = isBusy;
    const custom = isCustom(settings);
    const profile = resolveProfile(settings);
    const hasTarget = settings.targetBytes !== null;
    // The typed text, not a number made from targetBytes: that would erase "0" and "0." before "0.05" is finished.
    const [targetText, setTargetText] = useState('');
    const changed = (Object.keys(DEFAULT_SETTINGS) as (keyof typeof DEFAULT_SETTINGS)[]).some(
        (key) => settings[key] !== DEFAULT_SETTINGS[key],
    );

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: openFilePicker,
    } = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });

    const renderDone = ({ file, result }: BatchItem<CompressionResult>) => {
        if (!result) return null;
        if (!result.blob) {
            return <span className="text-xs text-amber-800">No smaller version found. Keep the original.</span>;
        }
        const { blob } = result;
        return (
            <>
                <span className="min-w-0 flex-1 text-sm text-gray-700">
                    <span className="font-mono">{formatSize(result.compressedSize)}</span>, saved{' '}
                    <span className="font-mono font-medium text-affirm">{savedLabel(result)}</span>
                    {result.targetMissed && settings.targetBytes !== null && (
                        <span className="block text-amber-800">
                            Above your {formatSize(settings.targetBytes)} target
                        </span>
                    )}
                </span>
                <PreviewDialog name={file.name}>
                    <PdfCompare before={file} after={blob} layout="slider" />
                </PreviewDialog>
                <Button
                    size="sm"
                    className="pointer-coarse:h-11"
                    variant="outline"
                    onClick={() => downloadAll([{ name: outputName(file), blob }], outputName(file))}
                >
                    <DownloadSimple className="mr-1.5 size-4" weight="bold" />
                    Download
                </Button>
            </>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ file, result }) => (result?.blob ? [{ name: outputName(file), blob: result.blob }] : [])),
            'compressed-pdfs.zip',
        );

    return (
        <div className="w-full">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Workspace */}
                <div className="lg:col-span-2 space-y-6">
                    <StepHeading step={1}>Files</StepHeading>
                    <div
                        {...getRootProps()}
                        className={cn(
                            items.length === 0 ? 'dropzone cursor-pointer px-6 py-12' : 'space-y-4',
                            isDragActive && 'border-primary bg-primary-50',
                        )}
                    >
                        <input {...getInputProps()} />
                        {items.length === 0 ? (
                            <div className="flex flex-col items-center justify-center text-center gap-4">
                                <UploadSimple className="size-10 text-brand" weight="bold" />
                                <div className="space-y-2">
                                    <p className="text-lg font-semibold text-ink">
                                        {isDragActive ? 'Drop your PDFs here' : 'Select PDF files'}
                                    </p>
                                    <p className="text-gray-600">or drag and drop as many PDFs as you like</p>
                                </div>
                                <Button size="lg" type="button">
                                    <Plus className="w-4 h-4 mr-2" weight="bold" />
                                    Select PDF files
                                </Button>
                            </div>
                        ) : (
                            <>
                                <BatchList
                                    items={items}
                                    renderDone={renderDone}
                                    onRemove={remove}
                                    onRetry={retry}
                                    onCancel={cancelOne}
                                    onClear={clear}
                                    onDownloadAll={handleDownloadAll}
                                />
                                <div className="flex flex-wrap gap-3">
                                    {(idleCount > 0 || isProcessing) && (
                                        <Button
                                            onClick={start}
                                            disabled={isProcessing}
                                            size="lg"
                                            className="h-12 flex-1 disabled:opacity-70"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <div className="mr-2 h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    Compressing...
                                                </>
                                            ) : (
                                                <>
                                                    <ArrowRight className="mr-2 h-5 w-5" weight="bold" />
                                                    {idleCount === 1
                                                        ? 'Compress 1 file'
                                                        : `Compress ${idleCount} files`}
                                                </>
                                            )}
                                        </Button>
                                    )}
                                    {isProcessing && (
                                        <Button size="lg" variant="outline" className="h-12" onClick={cancelAll}>
                                            Cancel all
                                        </Button>
                                    )}
                                    <Button size="lg" variant="outline" className="h-12" onClick={openFilePicker}>
                                        <Plus className="w-4 h-4 mr-2" weight="bold" />
                                        Add more files
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                    <DriveLinkImport onFile={(file) => add([file])} disabled={isProcessing} />
                </div>

                {/* Sidebar Controls */}
                <div className="lg:col-span-1">
                    <div className="panel space-y-6 p-5">
                        <StepHeading step={2}>Settings</StepHeading>

                        <div className="space-y-6">
                            {/* Compression level */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-700">Compression level</p>
                                    <span className="text-sm font-medium text-ink capitalize">
                                        {custom ? 'Custom' : settings.level}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1 rounded-full bg-washi-deep p-1">
                                    {LEVELS.map((level) => (
                                        <button
                                            key={level}
                                            type="button"
                                            aria-pressed={settings.level === level && !custom}
                                            disabled={isProcessing}
                                            onClick={() => updateSettings({ level, quality: null, maxImageSide: null })}
                                            className="min-h-11 cursor-pointer rounded-full text-sm font-medium capitalize text-gray-700 transition-colors aria-pressed:bg-solid aria-pressed:text-white disabled:cursor-not-allowed"
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-600">
                                    {COMPRESSION_LEVELS[settings.level].description}
                                </p>
                            </div>

                            {/* Advanced */}
                            <details className="space-y-4 pt-4 border-t border-gray-200">
                                <summary className="cursor-pointer text-sm font-medium text-gray-700">Advanced</summary>
                                <div className="space-y-5 pt-4">
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <Label id="pdf-quality-label" className="text-sm font-medium text-gray-700">
                                                Image quality
                                            </Label>
                                            <span className="font-mono text-sm text-ink">
                                                {Math.round(profile.quality * 100)}%
                                            </span>
                                        </div>
                                        <Slider
                                            aria-labelledby="pdf-quality-label"
                                            min={20}
                                            max={95}
                                            step={5}
                                            value={[Math.round(profile.quality * 100)]}
                                            disabled={isProcessing || hasTarget}
                                            onValueChange={([value]) => updateSettings({ quality: value / 100 })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="pdf-image-side" className="text-sm font-medium text-gray-700">
                                            Longest image side
                                        </Label>
                                        <select
                                            id="pdf-image-side"
                                            value={
                                                settings.maxImageSide ??
                                                (Number.isFinite(profile.maxImageSide) ? profile.maxImageSide : 0)
                                            }
                                            disabled={isProcessing || hasTarget || settings.flattenPages}
                                            onChange={(e) => updateSettings({ maxImageSide: Number(e.target.value) })}
                                            className="h-11 w-full rounded-lg border border-gray-200 bg-surface px-3 text-sm text-ink"
                                        >
                                            {IMAGE_SIDE_CHOICES.map((side) => (
                                                <option key={side} value={side}>
                                                    {side === 0 ? 'Original size' : `${side} px`}
                                                </option>
                                            ))}
                                        </select>
                                        {settings.flattenPages && (
                                            <p className="text-xs text-gray-600">Not used when flattening pages.</p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="pdf-target" className="text-sm font-medium text-gray-700">
                                            Get under (MB)
                                        </Label>
                                        <input
                                            id="pdf-target"
                                            type="number"
                                            inputMode="decimal"
                                            min="0.05"
                                            step="0.1"
                                            placeholder="Off"
                                            disabled={isProcessing}
                                            value={targetText}
                                            onChange={(e) => {
                                                setTargetText(e.target.value);
                                                const mb = Number(e.target.value);
                                                updateSettings({
                                                    targetBytes: mb > 0 ? Math.round(mb * 1048576) : null,
                                                });
                                            }}
                                            className="h-11 w-full rounded-lg border border-gray-200 bg-surface px-3 text-sm text-ink"
                                        />
                                        <p className="text-xs text-gray-600">
                                            Tries up to 6 runs to fit this size. Quality and image size are chosen for
                                            you while it is set.
                                        </p>
                                    </div>
                                </div>
                            </details>

                            {/* Options */}
                            <div className="space-y-4 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="space-y-0.5">
                                        <Label
                                            htmlFor="pdf-remove-metadata"
                                            className="text-sm font-medium text-gray-700"
                                        >
                                            Remove metadata
                                        </Label>
                                        <p className="text-xs text-gray-600">Strip author, creation date, etc.</p>
                                    </div>
                                    <Switch
                                        id="pdf-remove-metadata"
                                        checked={settings.removeMetadata}
                                        disabled={isProcessing}
                                        onCheckedChange={(checked) => updateSettings({ removeMetadata: checked })}
                                    />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="pdf-flatten" className="text-sm font-medium text-gray-700">
                                            Flatten pages to images
                                        </Label>
                                        <p className="text-xs text-gray-600">
                                            For scans. Text can no longer be selected, and links and forms are removed.
                                        </p>
                                    </div>
                                    <Switch
                                        id="pdf-flatten"
                                        checked={settings.flattenPages}
                                        disabled={isProcessing}
                                        onCheckedChange={(checked) => updateSettings({ flattenPages: checked })}
                                    />
                                </div>
                            </div>
                            {changed && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    disabled={isProcessing}
                                    onClick={() => {
                                        setTargetText('');
                                        updateSettings(DEFAULT_SETTINGS);
                                    }}
                                >
                                    <ArrowCounterClockwise className="mr-2 size-4" weight="bold" />
                                    Reset to defaults
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
