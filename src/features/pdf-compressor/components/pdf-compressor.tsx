'use client';

import { useDropzone } from 'react-dropzone';
import { UploadSimple, X, Sliders, DownloadSimple, File as PhosphorFile, WarningCircle, ArrowRight, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { usePDFCompressor } from '../hooks/use-pdf-compressor';
import { COMPRESSION_LEVELS } from '../constants';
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                {/* Main Workspace */}
                <div className="lg:col-span-2 space-y-6">
                    {!file ? (
                        <div
                            {...getRootProps()}
                            className={cn(
                                "relative border-2 border-dashed rounded-2xl p-16 transition-all duration-300 cursor-pointer",
                                isDragActive
                                    ? "border-primary-500 bg-primary-50"
                                    : "border-gray-300 hover:border-primary-400 hover:bg-gray-50"
                            )}
                        >
                            <input {...getInputProps()} />
                            <div className="flex flex-col items-center justify-center text-center space-y-6">
                                <div className={cn(
                                    "w-20 h-20 rounded-2xl flex items-center justify-center transition-all",
                                    isDragActive ? "bg-primary-100" : "bg-gray-100"
                                )}>
                                    <UploadSimple className={cn(
                                        "w-10 h-10 transition-colors",
                                        isDragActive ? "text-primary-600" : "text-gray-400"
                                    )}  weight="duotone"/>
                                </div>
                                <div className="space-y-2">
                                    <p className="text-xl font-semibold text-gray-900">
                                        {isDragActive ? "Drop your PDF here" : "Select PDF file"}
                                    </p>
                                    <p className="text-gray-500">
                                        or drag and drop PDF file here to compress
                                    </p>
                                </div>
                                <Button size="lg" type="button">
                                    <Plus className="w-4 h-4 mr-2"  weight="duotone"/>
                                    Select PDF file
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* File Card */}
                            <Card className="p-6 border border-gray-200 rounded-xl bg-white">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                                            <PhosphorFile className="w-6 h-6" />
                                        </div>
                                        <div className="overflow-hidden">
                                            <p className="font-medium text-gray-900 truncate max-w-50 sm:max-w-xs">
                                                {file.name}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                PDF • {formatSize(file.size)}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => selectFile(null)}
                                        aria-label="Remove file"
                                        className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg h-9 w-9"
                                    >
                                        <X className="w-5 h-5"  weight="duotone"/>
                                    </Button>
                                </div>
                            </Card>

                            {/* Results */}
                            {result && !result.url && (
                                <div role="status" className="bg-amber-50 border border-amber-100 rounded-xl p-5 space-y-1">
                                    <p className="font-semibold text-amber-900">No smaller version found</p>
                                    <p className="text-sm text-amber-800">
                                        These settings would not make the file smaller, so keep your original.
                                        {settings.flattenPages
                                            ? ' Text-heavy files are usually smallest without flattening.'
                                            : ' Try a higher level, or flatten pages if this is a scanned document.'}
                                    </p>
                                </div>
                            )}
                            {result?.url && (
                                <div className="space-y-6">
                                    <div role="status" className="grid grid-cols-2 gap-4">
                                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-5">
                                            <p className="text-emerald-700 text-xs font-medium uppercase tracking-wide mb-1">
                                                New Size
                                            </p>
                                            <p className="text-2xl font-semibold text-emerald-900">
                                                {formatSize(result.compressedSize)}
                                            </p>
                                        </div>
                                        <div className="bg-primary-50 border border-primary-100 rounded-xl p-5">
                                            <p className="text-primary-700 text-xs font-medium uppercase tracking-wide mb-1">
                                                Saved
                                            </p>
                                            <p className="text-2xl font-semibold text-primary-900">
                                                {savedLabel(result)}
                                            </p>
                                        </div>
                                    </div>

                                    <Button
                                        asChild
                                        size="lg"
                                        className="w-full h-12 bg-linear-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 shadow-lg shadow-primary-500/25"
                                    >
                                        <a href={result.url} download={`compressed-${file.name}`}>
                                            <DownloadSimple className="mr-2 h-5 w-5"  weight="duotone"/>
                                            Download Compressed PDF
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
                                        className="w-full h-12 bg-linear-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 shadow-lg shadow-primary-500/25 disabled:opacity-70"
                                    >
                                        {isProcessing ? (
                                            <>
                                                <div className="mr-2 h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Compressing... {progress}%
                                            </>
                                        ) : (
                                            <>
                                                <ArrowRight className="mr-2 h-5 w-5"  weight="duotone"/>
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
                                                className="bg-primary-500 h-2 rounded-full transition-all duration-300 ease-out"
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
                    <Card className="p-6 border border-gray-200 rounded-xl bg-white space-y-6">
                        <div className="flex items-center gap-2 pb-4 border-b border-gray-100">
                            <Sliders className="w-4 h-4 text-primary-600"  weight="duotone"/>
                            <h3 className="font-semibold text-gray-900">Settings</h3>
                        </div>

                        <div className="space-y-6">
                            {/* Compression Level */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-700">
                                        Compression Level
                                    </p>
                                    <span className="text-xs font-medium text-primary-600 capitalize">
                                        {settings.level}
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100 rounded-lg">
                                    {LEVELS.map((level) => (
                                        <button
                                            key={level}
                                            type="button"
                                            aria-pressed={settings.level === level}
                                            disabled={isProcessing}
                                            onClick={() => updateSettings({ level })}
                                            className={cn(
                                                "py-2 text-xs font-medium rounded-md transition-all capitalize cursor-pointer disabled:cursor-not-allowed",
                                                settings.level === level
                                                    ? "bg-white text-gray-900 shadow-sm"
                                                    : "text-gray-500 hover:text-gray-700"
                                            )}
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-500">
                                    {COMPRESSION_LEVELS[settings.level].description}
                                </p>
                            </div>

                            {/* Options */}
                            <div className="space-y-4 pt-4 border-t border-gray-100">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="pdf-remove-metadata" className="text-sm font-medium text-gray-700">
                                            Remove metadata
                                        </Label>
                                        <p className="text-xs text-gray-500">
                                            Strip author, creation date, etc.
                                        </p>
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
                                        <p className="text-xs text-gray-500">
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

                        {/* Tip */}
                        <div className="p-4 rounded-lg bg-amber-50 border border-amber-100 flex gap-3">
                            <WarningCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"  weight="duotone"/>
                            <p className="text-xs text-amber-800 leading-relaxed">
                                PDFs with many photos shrink the most. Text-only files are often already close to their smallest size.
                            </p>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}
