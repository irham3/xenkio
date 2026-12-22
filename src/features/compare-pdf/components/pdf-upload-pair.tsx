'use client';

import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { PdfInfo } from '../types';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { CompareScene } from './compare-scene';
import { PagePrint } from './page-print';

interface SinglePdfDropzoneProps {
    label: string;
    pdfInfo: PdfInfo | null;
    onFileSelect: (file: File) => void;
    onClear: () => void;
    disabled?: boolean;
}

function SinglePdfDropzone({ label, pdfInfo, onFileSelect, onClear, disabled }: SinglePdfDropzoneProps) {
    const dropzone = useDropzone({
        onDrop: (accepted: File[]) => {
            if (accepted.length > 0) onFileSelect(accepted[0]);
        },
        onDropRejected: () => toast.error('Please choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 1,
        multiple: false,
        disabled,
    });

    const formatSize = (bytes: number) => {
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
        return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    };

    return (
        <div className="min-w-0 space-y-3">
            <h2 className="text-xl font-semibold text-ink">{label}</h2>
            {pdfInfo ? (
                <>
                    <PagePrint pdf={pdfInfo} />
                    <p className="font-medium break-words text-ink">{pdfInfo.name}</p>
                    <p className="text-gray-600 tabular-nums">
                        {pdfInfo.numPages} page{pdfInfo.numPages !== 1 ? 's' : ''}, {formatSize(pdfInfo.size)}
                    </p>
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={disabled}
                        aria-label={`Remove ${pdfInfo.name}`}
                        className="link-action"
                    >
                        Remove
                    </button>
                </>
            ) : (
                <div className="flex min-h-40 items-center">
                    <AddFiles dropzone={dropzone} label="Choose a PDF" disabled={disabled} />
                </div>
            )}
        </div>
    );
}

interface PdfUploadPairProps {
    pdfA: PdfInfo | null;
    pdfB: PdfInfo | null;
    onSelectA: (file: File) => void;
    onSelectB: (file: File) => void;
    onClearA: () => void;
    onClearB: () => void;
    disabled?: boolean;
    onCompare: () => void;
    isComparing: boolean;
}

export function PdfUploadPair({
    pdfA,
    pdfB,
    onSelectA,
    onSelectB,
    onClearA,
    onClearB,
    disabled,
    onCompare,
    isComparing,
}: PdfUploadPairProps) {
    const canCompare = !!(pdfA && pdfB) && !isComparing;
    const selectBoth = ([first, second]: File[]) => {
        if (first) onSelectA(first);
        if (second) onSelectB(second);
    };
    const dropzone = useDropzone({
        onDrop: selectBoth,
        onDropRejected: () => toast.error('Choose up to two PDF files.'),
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 2,
        disabled,
    });

    if (!pdfA && !pdfB) {
        return (
            <StartSheet
                dropzone={dropzone}
                title="Drop two PDFs here"
                hint="The original and the changed one. You can also add them one at a time"
                action="Choose PDF files"
                disabled={disabled}
                onFiles={selectBoth}
                sample={{ label: 'Try two sample files', files: ['contract', 'invoice'] }}
                scene={<CompareScene />}
            />
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
                <SinglePdfDropzone
                    label="Original (A)"
                    pdfInfo={pdfA}
                    onFileSelect={onSelectA}
                    onClear={onClearA}
                    disabled={disabled}
                />
                <SinglePdfDropzone
                    label="Changed (B)"
                    pdfInfo={pdfB}
                    onFileSelect={onSelectB}
                    onClear={onClearB}
                    disabled={disabled}
                />
            </div>

            {!(pdfA && pdfB) && <DriveLinkImport onFile={pdfA ? onSelectB : onSelectA} disabled={disabled} />}

            <button type="button" onClick={onCompare} disabled={!canCompare} className="btn-primary min-h-12 px-8">
                {isComparing ? 'Comparing' : 'Compare PDFs'}
            </button>
        </div>
    );
}
