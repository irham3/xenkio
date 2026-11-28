'use client';

import { useDropzone } from 'react-dropzone';
import { FileText, UploadSimple, X, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { PdfInfo } from '../types';

interface SinglePdfDropzoneProps {
    label: string;
    accentClass: string;
    pdfInfo: PdfInfo | null;
    onFileSelect: (file: File) => void;
    onClear: () => void;
    disabled?: boolean;
}

function SinglePdfDropzone({
    label,
    accentClass,
    pdfInfo,
    onFileSelect,
    onClear,
    disabled,
}: SinglePdfDropzoneProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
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
                        'relative flex min-h-40 items-center gap-3 rounded-2xl border-2 bg-white p-4',
                        accentClass
                    )}
                >
                    <FileText className="size-8 shrink-0 text-primary" weight="duotone"/>
                    <div className="flex-1 min-w-0">
                        <p
                            className="font-semibold text-ink truncate text-sm"
                            title={pdfInfo.name}
                        >
                            {pdfInfo.name}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-gray-600">
                            {pdfInfo.numPages} page{pdfInfo.numPages !== 1 ? 's' : ''} ·{' '}
                            {formatSize(pdfInfo.size)}
                        </p>
                    </div>
                    <CheckCircle className="w-5 h-5 text-success-500 shrink-0"  weight="duotone"/>
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={disabled}
                        aria-label={`Remove ${pdfInfo.name}`}
                        className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full text-gray-600 hover:text-error-600 hover:bg-error-50 transition-colors"
                    >
                        <X className="w-3.5 h-3.5"  weight="duotone"/>
                    </button>
                </div>
            ) : (
                <div
                    {...getRootProps()}
                    className={cn(
                    'dropzone flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 p-6',
                    isDragActive && 'border-primary bg-primary-50'
                )}
                >
                    <input {...getInputProps()} />
                    <UploadSimple className="size-8 text-primary" weight="duotone"/>
                    <div className="text-center space-y-1">
                        <p className="text-sm font-semibold text-ink">
                            {isDragActive ? 'Drop PDF here' : 'Select PDF'}
                        </p>
                        <p className="text-xs text-gray-600">Drag & drop or click to browse</p>
                    </div>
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
                    <span className="text-xs font-semibold text-gray-600">VS</span>
                    <div className="h-px sm:h-16 w-16 sm:w-px bg-gray-200" />
                </div>

                <SinglePdfDropzone
                    label="Modified PDF (Version B)"
                    accentClass="border-orange-200"
                    pdfInfo={pdfB}
                    onFileSelect={onSelectB}
                    onClear={onClearB}
                    disabled={disabled}
                />
            </div>

            <Button
                onClick={onCompare}
                disabled={!canCompare}
                className="h-12 w-full text-base"
            >
                {isComparing ? 'Comparing…' : 'Compare PDFs'}
            </Button>
        </div>
    );
}
