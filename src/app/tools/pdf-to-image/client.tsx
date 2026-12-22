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
import { FirstPage } from '@/components/tools/first-page';

export default function PdfToImageClient() {
    const [options, setOptions] = useState<ConversionOptions>({
        scale: 1.5, // High quality default
        format: 'jpg',
        quality: 0.92,
        pageRange: '',
    });
    const { items, add, start, reset, remove, retry, cancelOne, isBusy, idleCount, done } = usePdfToImage(options);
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
            <span className="min-w-0 flex-1 text-gray-600">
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

    if (items.length === 0) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop PDF files here"
                hint="Save every page as a JPG, PNG or WebP picture"
                action="Choose PDF files"
                onFiles={add}
                sample={{ label: 'Try a sample contract', files: ['contract'] }}
                scene={<PdfToImageScene />}
            />
        );
    }

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
                <FirstPage file={items[0].file} className="mx-auto" />
                <BatchList
                    items={items}
                    renderDone={renderDone}
                    onRemove={remove}
                    onRetry={retry}
                    onCancel={cancelOne}
                    onDownloadAll={handleDownloadAll}
                    downloadAllLabel="Download every image (ZIP)"
                />
                {done.map(({ id, file, result }) =>
                    result ? (
                        <div key={id} className="w-full space-y-2">
                            <h2 className="truncate text-xl font-semibold text-ink" title={file.name}>
                                {file.name}
                            </h2>
                            <OutputFiles files={result.pages} zipName={result.zipFileName} />
                        </div>
                    ) : null,
                )}
                <AddFiles dropzone={dropzone} label="Add more PDFs" drive={{ onFiles: add }} />
            </div>

            <ConversionControls
                options={options}
                onChange={changeOptions}
                disabled={isBusy}
                onConvert={start}
                isProcessing={isBusy}
                fileCount={idleCount}
            />
        </div>
    );
}
