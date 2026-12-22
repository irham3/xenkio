import type { ReactNode } from 'react';
import type { DropzoneState } from 'react-dropzone';
import { StartSheet } from '@/components/tools/start-sheet';
import { OrganizeScene } from './organize-scene';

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

interface OpenScreenProps {
    dropzone: DropzoneState;
    onFiles: (files: File[]) => void;
    pendingLoads: number;
    error: string | null;
    dropOverlay: ReactNode;
}

/** What shows before any file is open. */
export function OpenScreen({ dropzone, onFiles, pendingLoads, error, dropOverlay }: OpenScreenProps) {
    return (
        <div className="space-y-3">
            <StartSheet
                dropzone={dropzone}
                title="Drop PDF files here"
                hint="See every page side by side, then drag, rotate, delete or add pages. Bookmarks and links keep working"
                action="Choose PDF files"
                disabled={pendingLoads > 0}
                onFiles={onFiles}
                sample={{ label: 'Try two sample files', files: ['contract', 'invoice'] }}
                scene={<OrganizeScene />}
            />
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
