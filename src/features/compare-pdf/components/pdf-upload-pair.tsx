'use client';

import { useDropzone } from '@/lib/file-drop';
import { FileText, X, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { DriveLinkImport } from '@/components/shared';
import { PdfInfo } from '../types';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { CompareScene } from './compare-scene';

interface SinglePdfDropzoneProps {
    label: string;
    accentClass: string;
    pdfInfo: PdfInfo | null;
    onFileSelect: (file: File) => void;
    onClear: () => void;
    disabled?: boolean;
}

function SinglePdfDropzone({ label, accentClass, pdfInfo, onFileSelect, onClear, disabled }: SinglePdfDropzoneProps) {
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
        <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-700 mb-2">{label}</p>
            {pdfInfo ? (
                <div
                    className={cn(
                        'relative flex min-h-40 items-center gap-3 rounded-2xl border-2 bg-surface p-4',
                        accentClass,
                    )}
                >
                    <FileText className="size-8 shrink-0 text-brand" weight="bold" />
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold text-ink truncate text-sm" title={pdfInfo.name}>
                            {pdfInfo.name}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-gray-600">
                            {pdfInfo.numPages} page{pdfInfo.numPages !== 1 ? 's' : ''} · {formatSize(pdfInfo.size)}
                        </p>
                    </div>
                    <CheckCircle className="w-5 h-5 text-success-600 shrink-0" weight="bold" />
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={disabled}
                        aria-label={`Remove ${pdfInfo.name}`}
                        className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full text-error-600 hover:bg-error-50 transition-colors"
                    >
                        <X className="w-3.5 h-3.5" weight="bold" />
                    </button>
                </div>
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
            <div className="flex flex-col sm:flex-row gap-4">
                <SinglePdfDropzone
                    label="Original PDF (Version A)"
                    accentClass="border-primary-200"
                    pdfInfo={pdfA}
                    onFileSelect={onSelectA}
                    onClear={onClearA}
                    disabled={disabled}
                />

                {/* Divider */}
                <div className="flex sm:flex-col items-center justify-center gap-2 shrink-0">
                    <div className="h-px sm:h-16 w-16 sm:w-px bg-gray-200" />
                    <span className="text-xs font-semibold text-gray-600">vs</span>
                    <div className="h-px sm:h-16 w-16 sm:w-px bg-gray-200" />
                </div>

                <SinglePdfDropzone
                    label="Modified PDF (Version B)"
                    accentClass="border-gray-300"
                    pdfInfo={pdfB}
                    onFileSelect={onSelectB}
                    onClear={onClearB}
                    disabled={disabled}
                />
            </div>

            {!(pdfA && pdfB) && <DriveLinkImport onFile={pdfA ? onSelectB : onSelectA} disabled={disabled} />}

            <Button onClick={onCompare} disabled={!canCompare} className="h-12 w-full text-base">
                {isComparing ? 'Comparing…' : 'Compare PDFs'}
            </Button>
        </div>
    );
}
