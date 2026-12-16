import type { ComponentProps, ReactNode } from 'react';
import { DriveLinkImport } from '@/components/shared';
import { PdfUploader } from '@/features/merge-pdf/components/pdf-uploader';

export function DropOverlay({ hasFiles }: { hasFiles: boolean }) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-primary-50/90"
        >
            <p className="text-lg font-semibold text-brand">
                {hasFiles ? 'Drop PDFs to add their pages' : 'Drop PDFs to open them'}
            </p>
        </div>
    );
}

/** What shows before any file is open. */
export function OpenScreen({
    isDragActive,
    getRootProps,
    getInputProps,
    onFile,
    pendingLoads,
    error,
    dropOverlay,
}: ComponentProps<typeof PdfUploader> & {
    onFile: (file: File) => void;
    pendingLoads: number;
    error: string | null;
    dropOverlay: ReactNode;
}) {
    return (
        <div className="space-y-3">
            <p className="text-center text-gray-600">
                Open one or more PDFs to see every page side by side. Drag them into order, rotate, delete or add pages,
                then download one file with its bookmarks and links still working.
            </p>
            <PdfUploader isDragActive={isDragActive} getRootProps={getRootProps} getInputProps={getInputProps} />
            <DriveLinkImport onFile={onFile} disabled={pendingLoads > 0} />
            <p role="status" className="text-center text-sm text-gray-600">
                {pendingLoads > 0 ? 'Reading files…' : ''}
            </p>
            {error && (
                <p role="alert" className="text-center text-sm text-error-600">
                    {error}
                </p>
            )}
            {dropOverlay}
        </div>
    );
}
