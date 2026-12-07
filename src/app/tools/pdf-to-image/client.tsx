'use client';

import { useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { BatchList } from '@/components/tools/batch-list';
import type { BatchItem } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { PdfDropper } from '@/features/pdf-to-image/components/pdf-dropper';
import { ConversionControls } from '@/features/pdf-to-image/components/conversion-controls';
import { usePdfToImage } from '@/features/pdf-to-image/hooks/use-pdf-to-image';
import { ConversionOptions, ConversionResult } from '@/features/pdf-to-image/types';

export default function PdfToImageClient() {
    const [options, setOptions] = useState<ConversionOptions>({
        scale: 1.5, // High quality default
        format: 'jpg',
        quality: 0.92,
        pageRange: '',
    });
    const { items, add, start, reset, remove, retry, cancelOne, clear, isBusy, idleCount, done } =
        usePdfToImage(options);

    // A result belongs to the settings that produced it.
    const changeOptions = (next: ConversionOptions) => {
        setOptions(next);
        reset();
    };

    const renderDone = ({ result }: BatchItem<ConversionResult>) => {
        if (!result) return null;
        const { zipBlob, zipFileName, pageCount, reducedPages } = result;
        return (
            <>
                <span className="min-w-0 flex-1 text-xs text-gray-700">
                    {pageCount} {pageCount === 1 ? 'image' : 'images'}
                    {reducedPages > 0 && (
                        <span className="block text-amber-800">
                            {reducedPages} oversized {reducedPages === 1 ? 'page' : 'pages'} at a lower resolution
                        </span>
                    )}
                </span>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadAll([{ name: zipFileName, blob: zipBlob }], zipFileName)}
                >
                    <DownloadSimple className="mr-1.5 size-4" weight="duotone" />
                    Download ZIP
                </Button>
            </>
        );
    };

    const handleDownloadAll = () =>
        downloadAll(
            done.flatMap(({ result }) => (result ? [{ name: result.zipFileName, blob: result.zipBlob }] : [])),
            'pdf-images.zip',
        );

    return (
        <div className="w-full">
            {items.length === 0 ? (
                <div className="mx-auto max-w-3xl space-y-4">
                    <PdfDropper onFilesSelect={add} />
                    <DriveLinkImport onFile={(file) => add([file])} />
                </div>
            ) : (
                <div className="flex flex-col-reverse lg:flex-row gap-6 items-start">
                    <div className="flex-1 w-full min-w-0 space-y-6">
                        <BatchList
                            items={items}
                            renderDone={renderDone}
                            onRemove={remove}
                            onRetry={retry}
                            onCancel={cancelOne}
                            onClear={clear}
                            onDownloadAll={handleDownloadAll}
                        />
                        <PdfDropper onFilesSelect={add} />
                    </div>

                    <div className="w-full lg:w-85 shrink-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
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
