'use client';

import { useState } from 'react';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { BatchList } from '@/components/tools/batch-list';
import type { BatchItem } from '@/hooks/use-batch';
import { OutputFiles } from '@/components/tools/output-files';
import { downloadAll } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { PdfToImageScene } from '@/features/pdf-to-image/components/pdf-to-image-scene';
import { ConversionControls } from '@/features/pdf-to-image/components/conversion-controls';
import { usePdfToImage } from '@/features/pdf-to-image/hooks/use-pdf-to-image';
import { ConversionOptions, ConversionResult } from '@/features/pdf-to-image/types';
import { StepHeading } from '@/components/tools/step-heading';

export default function PdfToImageClient() {
    const [options, setOptions] = useState<ConversionOptions>({
        scale: 1.5, // High quality default
        format: 'jpg',
        quality: 0.92,
        pageRange: '',
    });
    const { items, add, start, reset, remove, retry, cancelOne, clear, isBusy, idleCount, done } =
        usePdfToImage(options);
    const dropzone = useDropzone({ onDrop: add, accept: { 'application/pdf': ['.pdf'] }, multiple: true });

    // A result belongs to the settings that produced it.
    const changeOptions = (next: ConversionOptions) => {
        setOptions(next);
        reset();
    };

    const renderDone = ({ result }: BatchItem<ConversionResult>) => {
        if (!result) return null;
        const { pageCount, reducedPages } = result;
        return (
            <span className="min-w-0 flex-1 text-xs text-gray-700">
                {pageCount} {pageCount === 1 ? 'image' : 'images'}
                {reducedPages > 0 && (
                    <span className="block text-amber-800">
                        {reducedPages} oversized {reducedPages === 1 ? 'page' : 'pages'} at a lower resolution
                    </span>
                )}
            </span>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ result }) => result?.pages ?? []),
            'pdf-images.zip',
        );

    return (
        <div className="w-full">
            {items.length === 0 ? (
                <StartSheet
                    dropzone={dropzone}
                    title="Drop PDF files here"
                    hint="Save every page as a JPG, PNG or WebP picture"
                    action="Choose PDF files"
                    onFiles={add}
                    sample={{ label: 'Try a sample contract', files: ['contract'] }}
                    scene={<PdfToImageScene />}
                />
            ) : (
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                    <div className="flex-1 w-full min-w-0 space-y-6 max-lg:contents">
                        <StepHeading step={1}>Files</StepHeading>
                        <BatchList
                            items={items}
                            renderDone={renderDone}
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={handleDownloadAll}
                            downloadAllLabel="Download every image (ZIP)"
                        />
                        {done.map(({ id, file, result }) =>
                            result ? (
                                <div key={id} className="w-full space-y-2">
                                    <h2 className="truncate text-sm font-semibold text-ink" title={file.name}>
                                        {file.name}
                                    </h2>
                                    <OutputFiles files={result.pages} zipName={result.zipFileName} />
                                </div>
                            ) : null,
                        )}
                        {/* Small screens: the add-more button sits below the settings so Convert stays close to the file list. */}
                        <div className="w-full max-lg:order-3">
                            <AddFiles dropzone={dropzone} label="Add more PDFs" />
                        </div>
                    </div>

                    <div className="w-full max-lg:order-2 lg:w-85 shrink-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                        <ConversionControls
                            options={options}
                            onChange={changeOptions}
                            disabled={isBusy}
                            onConvert={start}
                            isProcessing={isBusy}
                            fileCount={idleCount}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
