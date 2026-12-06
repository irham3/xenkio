'use client';

import { useDropzone } from 'react-dropzone';
import {
    UploadSimple,
    X,
    Sliders,
    DownloadSimple,
    File as PhosphorFile,
    ArrowRight,
    Plus,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { usePDFCompressor } from '../hooks/use-pdf-compressor';
import { COMPRESSION_LEVELS, IMAGE_SIDE_CHOICES } from '../constants';
import { isCustom, resolveProfile } from '../lib/settings';
import { CompressionLevel, CompressionResult } from '../types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const LEVELS: CompressionLevel[] = ['low', 'medium', 'high'];

function savedLabel({ originalSize, compressedSize }: CompressionResult): string {
    const percent = ((originalSize - compressedSize) / originalSize) * 100;
    return percent < 1 ? '<1%' : `${Math.floor(percent)}%`;
}

export function PDFCompressor() {
    const { file, selectFile, settings, updateSettings, progress, result, compress } = usePDFCompressor();
    const isProcessing = progress !== null;
    const custom = isCustom(settings);
    const profile = resolveProfile(settings);
    const hasTarget = settings.targetBytes !== null;

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: ([selected]) => {
            if (selected) selectFile(selected);
        },
        onDropRejected: () => toast.error('Drop a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    return (
        <div className="w-full">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Workspace */}
                <div className="lg:col-span-2 space-y-6">
                    {!file ? (
                        <div className="space-y-4">
                            <div
                                {...getRootProps()}
                                className={cn(
                                    'dropzone cursor-pointer px-6 py-12',
                                    isDragActive && 'border-primary bg-primary-50',
                                )}
                            >
                                <input {...getInputProps()} />
                                <div className="flex flex-col items-center justify-center text-center gap-4">
                                    <UploadSimple className="size-10 text-brand" weight="duotone" />
                                    <div className="space-y-2">
                                        <p className="text-lg font-semibold text-ink">
                                            {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                                        </p>
                                        <p className="text-gray-600">or drag and drop one PDF here</p>
                                    </div>
                                    <Button size="lg" type="button">
                                        <Plus className="w-4 h-4 mr-2" weight="duotone" />
                                        Select PDF file
                                    </Button>
                                </div>
                            </div>
                            <DriveLinkImport onFile={selectFile} />
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* File Card */}
                            <div className="panel p-5">
                                <div className="flex items-center justify-between">
                                    <div className="flex min-w-0 items-center gap-4">
                                        <div className="shrink-0 text-brand">
                                            <PhosphorFile className="w-6 h-6" />
                                        </div>
                                        <div className="overflow-hidden">
                                            <p className="font-medium text-ink truncate max-w-50 sm:max-w-xs">
                                                {file.name}
                                            </p>
                                            <p className="font-mono text-sm text-gray-600">
                                                PDF, {formatSize(file.size)}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => selectFile(null)}
                                        aria-label="Remove file"
                                        className="text-gray-500 hover:text-error-600 hover:bg-error-50 shrink-0"
                                    >
                                        <X className="w-5 h-5" weight="duotone" />
                                    </Button>
                                </div>
                            </div>

                            {/* Results */}
                            {result && !result.url && (
                                <div
                                    role="status"
                                    className="bg-amber-50 border border-amber-100 rounded-xl p-5 space-y-1"
                                >
                                    <p className="font-semibold text-amber-900">No smaller version found</p>
                                    <p className="text-sm text-amber-800">
                                        Keep your original.
                                        {settings.flattenPages
                                            ? ' Text-heavy files are usually smallest without flattening.'
                                            : ' Try a higher level, or flatten pages if this is a scanned document.'}
                                    </p>
                                </div>
                            )}
                            {result?.url && (
                                <div className="space-y-6">
                                    {result.targetMissed && settings.targetBytes !== null && (
                                        <p role="status" className="text-sm text-amber-800">
                                            Smallest we could reach: {formatSize(result.compressedSize)}. Your target
                                            was {formatSize(settings.targetBytes)}.
                                        </p>
                                    )}
                                    <div role="status" className="grid grid-cols-2 gap-4">
                                        <div className="bg-success-50 border border-success-100 rounded-xl p-5">
                                            <p className="text-success-700 text-xs font-medium mb-1">New size</p>
                                            <p className="font-mono text-2xl font-semibold text-ink">
                                                {formatSize(result.compressedSize)}
                                            </p>
                                        </div>
                                        <div className="bg-primary-50 border border-primary-100 rounded-xl p-5">
                                            <p className="text-primary-700 text-xs font-medium mb-1">Saved</p>
                                            <p className="font-mono text-2xl font-semibold text-ink">
                                                {savedLabel(result)}
                                            </p>
                                        </div>
                                    </div>

                                    <Button asChild size="lg" className="w-full h-12">
                                        <a href={result.url} download={`compressed-${file.name}`}>
                                            <DownloadSimple className="mr-2 h-5 w-5" weight="duotone" />
                                            Download compressed PDF
                                        </a>
                                    </Button>
                                </div>
                            )}

                            {/* Compress Button */}
                            {!result && (
                                <div className="space-y-3">
                                    <Button
                                        onClick={compress}
                                        disabled={isProcessing}
                                        size="lg"
                                        className="w-full h-12 disabled:opacity-70"
                                    >
                                        {isProcessing ? (
                                            <>
                                                <div className="mr-2 h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Compressing... {progress}%
                                            </>
                                        ) : (
                                            <>
                                                <ArrowRight className="mr-2 h-5 w-5" weight="duotone" />
                                                Compress PDF
                                            </>
                                        )}
                                    </Button>
                                    {isProcessing && (
                                        <div
                                            role="progressbar"
                                            aria-label="Compression progress"
                                            aria-valuenow={progress}
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            className="w-full bg-gray-200 rounded-full h-2 overflow-hidden"
                                        >
                                            <div
                                                className="h-2 rounded-full bg-primary transition-[width] duration-300 ease-out"
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Sidebar Controls */}
                <div className="lg:col-span-1">
                    <div className="panel space-y-6 p-5">
                        <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                            <Sliders className="w-4 h-4 text-brand" weight="duotone" />
                            <h2 className="font-semibold text-ink">Settings</h2>
                        </div>

                        <div className="space-y-6">
                            {/* Compression level */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-700">Compression level</p>
                                    <span className="text-xs font-medium text-brand capitalize">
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
                                            <Label htmlFor="pdf-quality" className="text-sm font-medium text-gray-700">
                                                Image quality
                                            </Label>
                                            <span className="text-xs font-medium text-primary">
                                                {Math.round(profile.quality * 100)}%
                                            </span>
                                        </div>
                                        <input
                                            id="pdf-quality"
                                            type="range"
                                            min="20"
                                            max="95"
                                            step="5"
                                            value={Math.round(profile.quality * 100)}
                                            disabled={isProcessing || hasTarget}
                                            onChange={(e) => updateSettings({ quality: Number(e.target.value) / 100 })}
                                            className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-primary-600"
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
                                            value={
                                                hasTarget ? Number((settings.targetBytes! / 1048576).toFixed(3)) : ''
                                            }
                                            onChange={(e) => {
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
                                    {(custom || hasTarget) && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={isProcessing}
                                            onClick={() =>
                                                updateSettings({ quality: null, maxImageSide: null, targetBytes: null })
                                            }
                                        >
                                            Reset to defaults
                                        </Button>
                                    )}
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
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
