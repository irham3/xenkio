'use client';

import { useZipExtractor } from '../hooks/use-zip-extractor';
import { ZipUploader } from './zip-uploader';
import { ZipFileList } from './zip-file-list';
import { ErrorSlip } from '@/components/tools/spread';
import { ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';

export function ZipExtractor() {
    const { files, zipName, isExtracting, error, progress, extractZip, downloadFiles } = useZipExtractor();

    return (
        <div className="w-full space-y-4">
            {error && <ErrorSlip>{error}</ErrorSlip>}

            {isExtracting ? (
                <div role="status" className="flex flex-col items-center justify-center py-20 space-y-6">
                    <ArrowsClockwise className="size-10 animate-spin text-brand" weight="bold" />
                    <div className="text-center space-y-2">
                        <h2 className="text-xl font-semibold text-ink">Extracting archive...</h2>
                        <p className="text-gray-600">Reading {zipName}</p>
                    </div>
                </div>
            ) : files.length > 0 ? (
                <ZipFileList
                    files={files}
                    zipName={zipName}
                    progress={progress}
                    onDownload={downloadFiles}
                    onOpen={extractZip}
                />
            ) : (
                <ZipUploader onUpload={extractZip} />
            )}
        </div>
    );
}
