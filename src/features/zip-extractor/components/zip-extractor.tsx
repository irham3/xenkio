'use client';

import { useZipExtractor } from '../hooks/use-zip-extractor';
import { DriveLinkImport } from '@/components/shared';
import { ZipUploader } from './zip-uploader';
import { ZipFileList } from './zip-file-list';
import { ArrowsClockwise, WarningCircle } from '@phosphor-icons/react/dist/ssr';

export function ZipExtractor() {
    const { files, zipName, isExtracting, error, progress, extractZip, reset, downloadFiles } = useZipExtractor();

    return (
        <div className="w-full space-y-4">
            {error && (
                <div
                    role="alert"
                    className="p-4 bg-error-50 border border-error-500/40 rounded-2xl flex items-center gap-3 text-error-600"
                >
                    <WarningCircle className="w-5 h-5 shrink-0" weight="duotone" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {isExtracting ? (
                <div role="status" className="flex flex-col items-center justify-center py-20 space-y-6">
                    <ArrowsClockwise className="size-10 animate-spin text-brand" weight="duotone" />
                    <div className="text-center space-y-2">
                        <h2 className="text-lg font-semibold text-ink">Extracting archive...</h2>
                        <p className="text-sm text-gray-600 font-medium">Reading {zipName}</p>
                    </div>
                </div>
            ) : files.length > 0 ? (
                <ZipFileList
                    files={files}
                    zipName={zipName}
                    progress={progress}
                    onDownload={downloadFiles}
                    onReset={reset}
                />
            ) : (
                <>
                    <ZipUploader onUpload={extractZip} />
                    <DriveLinkImport onFile={extractZip} />
                </>
            )}
        </div>
    );
}
