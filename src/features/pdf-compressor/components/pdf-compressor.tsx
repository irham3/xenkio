'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { SqueezeScene } from './squeeze-scene';
import { useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { DownloadSimple, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Fold } from '@/components/shared/fold';
import { Choices } from '@/components/tools/spread';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { BatchList } from '@/components/tools/batch-list';
import { PreviewDialog } from '@/components/tools/media-preview';
import { PdfCompare } from '@/components/tools/pdf-compare';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { FirstPage } from '@/components/tools/first-page';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { usePDFCompressor } from '../hooks/use-pdf-compressor';
import { COMPRESSION_LEVELS, DEFAULT_SETTINGS, IMAGE_SIDE_CHOICES } from '../constants';
import { isCustom, resolveProfile } from '../lib/settings';
import { CompressionLevel, CompressionResult } from '../types';
import { cn } from '@/lib/utils';

const LEVELS: CompressionLevel[] = ['low', 'medium', 'high'];
const LEVEL_NAMES: Record<CompressionLevel, string> = { low: 'Low', medium: 'Medium', high: 'High' };

function savedLabel({ originalSize, compressedSize }: CompressionResult): string {
    const percent = ((originalSize - compressedSize) / originalSize) * 100;
    return percent < 1 ? '<1%' : `${Math.floor(percent)}%`;
}

const outputName = (file: File) => `compressed-${file.name}`;

/** The size field counts in MB, or in KB on a page about a KB limit, where 1000 bytes fits every form's count. */
const TARGET_UNITS = {
    MB: { bytes: 1048576, min: '0.05', step: '0.1' },
    KB: { bytes: 1000, min: '20', step: '10' },
};

interface PDFCompressorProps {
    /** Target size in KB to start with. */
    presetKb?: number;
}

export function PDFCompressor({ presetKb }: PDFCompressorProps) {
    const unitName = presetKb ? 'KB' : 'MB';
    const unit = TARGET_UNITS[unitName];
    const defaultTarget = presetKb ? String(presetKb) : '';
    const defaults = { ...DEFAULT_SETTINGS, targetBytes: presetKb ? presetKb * unit.bytes : null };
    const {
        items,
        add,
        start,
        remove,
        retry,
        cancelOne,
        cancelAll,
        isBusy,
        idleCount,
        done,
        settings,
        updateSettings,
    } = usePDFCompressor(defaults);
    const isProcessing = isBusy;
    const custom = isCustom(settings);
    const profile = resolveProfile(settings);
    const hasTarget = settings.targetBytes !== null;
    // The typed text, not a number made from targetBytes: that would erase "0" and "0." before "0.05" is finished.
    const [targetText, setTargetText] = useState(defaultTarget);
    const changed = (Object.keys(defaults) as (keyof typeof defaults)[]).some((key) => settings[key] !== defaults[key]);

    const dropzone = useDropzone({
        onDrop: add,
        accept: { 'application/pdf': ['.pdf'] },
        multiple: true,
        noClick: items.length > 0,
        noKeyboard: items.length > 0,
    });
    const { getRootProps, getInputProps, isDragActive } = dropzone;
    const adder = useDropzone({ onDrop: add, accept: { 'application/pdf': ['.pdf'] }, disabled: isProcessing });

    const renderDone = ({ file, result }: BatchItem<CompressionResult>) => {
        if (!result) return null;
        if (!result.blob) {
            return <span className="text-[0.9375rem] text-ink">No smaller version found. Keep the original</span>;
        }
        const { blob } = result;
        return (
            <>
                <span className="min-w-0 flex-1 text-[0.9375rem] text-ink">
                    {formatSize(result.originalSize)} became <strong>{formatSize(result.compressedSize)}</strong>, saved{' '}
                    {savedLabel(result)}
                    {result.targetMissed && settings.targetBytes !== null && (
                        <span className="block text-error-600">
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

    if (items.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop PDF files here"
                hint="As many as you like. Pick a level or a target size after that"
                action="Choose PDF files"
                onFiles={add}
                sample={{ label: 'Try a sample file', files: ['contract'] }}
                scene={<SqueezeScene />}
            />
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="tool-stage min-w-0 space-y-6">
                <div {...getRootProps()} className={cn('start-sheet space-y-6', isDragActive && 'start-sheet-over')}>
                    <input {...getInputProps()} />
                    <FirstPage file={items[0].file} className="mx-auto" />
                    <BatchList
                        items={items}
                        renderDone={renderDone}
                        onRemove={remove}
                        onRetry={retry}
                        onCancel={cancelOne}
                        onDownloadAll={handleDownloadAll}
                    />
                </div>
                <AddFiles dropzone={adder} label="Add more files" drive={{ onFiles: add }} disabled={isProcessing} />
            </div>

            <div className="tool-side space-y-4">
                <section>
                    <h2 className="text-xl font-semibold text-ink">
                        Compression: <span className="capitalize">{custom ? 'custom' : settings.level}</span>
                    </h2>
                    <Choices
                        legend="Compression level"
                        name="pdf-level"
                        value={custom ? '' : settings.level}
                        options={LEVELS.map((level) => ({
                            value: level,
                            label: LEVEL_NAMES[level],
                            disabled: isProcessing,
                        }))}
                        onChange={(level) => {
                            const next = LEVELS.find((entry) => entry === level);
                            if (next) updateSettings({ level: next, quality: null, maxImageSide: null });
                        }}
                    />
                    <p className="text-[0.9375rem] text-gray-600">{COMPRESSION_LEVELS[settings.level].description}</p>
                </section>

                <section className="space-y-4 border-t border-dashed border-gray-300 pt-4">
                    <div className="flex items-center justify-between gap-3">
                        <label htmlFor="pdf-remove-metadata">
                            <span className="block font-medium text-ink">Remove metadata</span>
                            <span className="block text-[0.9375rem] text-gray-600">
                                Strip author, creation date, etc.
                            </span>
                        </label>
                        <Switch
                            id="pdf-remove-metadata"
                            checked={settings.removeMetadata}
                            disabled={isProcessing}
                            onCheckedChange={(checked) => updateSettings({ removeMetadata: checked })}
                        />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <label htmlFor="pdf-flatten">
                            <span className="block font-medium text-ink">Flatten pages to images</span>
                            <span className="block text-[0.9375rem] text-gray-600">
                                For scans. Text can no longer be selected, and links and forms are removed
                            </span>
                        </label>
                        <Switch
                            id="pdf-flatten"
                            checked={settings.flattenPages}
                            disabled={isProcessing}
                            onCheckedChange={(checked) => updateSettings({ flattenPages: checked })}
                        />
                    </div>
                </section>

                <Fold label="Advanced" defaultOpen={presetKb !== undefined}>
                    <div className="space-y-5 pb-4">
                        <div className="space-y-1">
                            <div className="flex justify-between font-medium text-ink">
                                <span id="pdf-quality-label">Image quality</span>
                                <span className="tabular-nums">{Math.round(profile.quality * 100)}%</span>
                            </div>
                            <Slider
                                aria-labelledby="pdf-quality-label"
                                min={20}
                                max={95}
                                step={5}
                                value={[Math.round(profile.quality * 100)]}
                                disabled={isProcessing || hasTarget}
                                onValueChange={([value]) => updateSettings({ quality: value / 100 })}
                                className="min-h-11"
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="pdf-image-side" className="block font-medium text-ink">
                                Longest image side
                            </label>
                            <select
                                id="pdf-image-side"
                                value={
                                    settings.maxImageSide ??
                                    (Number.isFinite(profile.maxImageSide) ? profile.maxImageSide : 0)
                                }
                                disabled={isProcessing || hasTarget || settings.flattenPages}
                                onChange={(e) => updateSettings({ maxImageSide: Number(e.target.value) })}
                                className="field w-full"
                            >
                                {IMAGE_SIDE_CHOICES.map((side) => (
                                    <option key={side} value={side}>
                                        {side === 0 ? 'Original size' : `${side} px`}
                                    </option>
                                ))}
                            </select>
                            {settings.flattenPages && (
                                <p className="text-[0.9375rem] text-gray-600">Not used when flattening pages</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="pdf-target" className="block font-medium text-ink">
                                Get under ({unitName})
                            </label>
                            <input
                                id="pdf-target"
                                type="number"
                                inputMode="decimal"
                                min={unit.min}
                                step={unit.step}
                                placeholder="Off"
                                disabled={isProcessing}
                                value={targetText}
                                onChange={(e) => {
                                    setTargetText(e.target.value);
                                    const size = Number(e.target.value);
                                    updateSettings({ targetBytes: size > 0 ? Math.round(size * unit.bytes) : null });
                                }}
                                className="field w-full"
                            />
                            <p className="text-[0.9375rem] text-gray-600">
                                Tries up to 6 runs to fit this size. Quality and image size are chosen for you while it
                                is set
                            </p>
                        </div>
                    </div>
                </Fold>

                {changed && (
                    <button
                        type="button"
                        className="link-action"
                        disabled={isProcessing}
                        onClick={() => {
                            setTargetText(defaultTarget);
                            updateSettings(defaults);
                        }}
                    >
                        Reset to defaults
                    </button>
                )}

                <div className="tool-action space-y-3 border-t border-dashed border-gray-300 pt-5">
                    {(idleCount > 0 || isProcessing) && (
                        <button
                            type="button"
                            onClick={start}
                            disabled={isProcessing}
                            className="btn-primary min-h-12 w-full"
                        >
                            {isProcessing && (
                                <SpinnerGap weight="bold" className="size-5 animate-spin" aria-hidden="true" />
                            )}
                            {isProcessing
                                ? 'Compressing'
                                : idleCount === 1
                                  ? 'Compress 1 file'
                                  : `Compress ${idleCount} files`}
                        </button>
                    )}
                    {isProcessing && (
                        <button type="button" className="btn-secondary w-full" onClick={cancelAll}>
                            Cancel all
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
