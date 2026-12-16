'use client';

import { FileImage, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { SUPPORTED_IMAGE_TYPES } from '../constants';

interface ImageUploaderProps {
    onUpload: (file: File) => void;
    isProcessing: boolean;
}

export function ImageUploader({ onUpload, isProcessing }: ImageUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles, rejectedFiles) => {
            if (acceptedFiles.length > 0) {
                onUpload(acceptedFiles[0]);
            } else if (rejectedFiles.length > 0) {
                toast.error('Unsupported file type');
            }
        },
        accept: Object.fromEntries(SUPPORTED_IMAGE_TYPES.map((type) => [type, []])),
        multiple: false,
        disabled: isProcessing,
    });

    return (
        <div className="w-full max-w-3xl mx-auto">
            <div
                {...getRootProps()}
                className={cn('dropzone cursor-pointer p-8 sm:p-12', isDragActive && 'border-primary bg-primary-50')}
            >
                <input {...getInputProps()} aria-label="Upload image" />
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <FileImage weight="bold" className="h-8 w-8 text-brand" />
                    <div className="space-y-2">
                        <p className="text-xl font-semibold text-ink">
                            {isDragActive ? 'Drop your image here' : 'Select an image'}
                        </p>
                        <p className="text-sm text-gray-600">PNG, JPG, WebP, GIF, SVG, BMP or ICO</p>
                    </div>
                    <Button size="lg" className="cursor-pointer" type="button" disabled={isProcessing}>
                        <Plus className="w-4 h-4 mr-2" weight="bold" />
                        {isProcessing ? 'Processing...' : 'Choose image'}
                    </Button>
                </div>
            </div>
            <DriveLinkImport onFile={onUpload} disabled={isProcessing} />
        </div>
    );
}
