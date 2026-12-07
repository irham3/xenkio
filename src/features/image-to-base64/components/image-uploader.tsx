'use client';

import { FileImage, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { SUPPORTED_IMAGE_TYPES } from '../constants';

interface ImageUploaderProps {
    onUpload: (files: File[]) => void;
    /** A smaller drop area once files are already listed. */
    compact?: boolean;
}

export function ImageUploader({ onUpload, compact = false }: ImageUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles, rejectedFiles) => {
            if (acceptedFiles.length > 0) onUpload(acceptedFiles);
            if (rejectedFiles.length > 0) {
                toast.error(
                    rejectedFiles.length === 1
                        ? 'Unsupported file type'
                        : `${rejectedFiles.length} files were skipped because they are not supported images`,
                );
            }
        },
        accept: Object.fromEntries(SUPPORTED_IMAGE_TYPES.map((type) => [type, []])),
        multiple: true,
    });

    return (
        <div className="w-full max-w-3xl mx-auto">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone cursor-pointer',
                    compact ? 'p-5' : 'p-8 sm:p-12',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} aria-label="Upload images" />
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    {!compact && <FileImage className="h-8 w-8 text-brand" />}
                    <div className="space-y-2">
                        <p className={cn('font-semibold text-ink', compact ? 'text-base' : 'text-xl')}>
                            {isDragActive ? 'Drop your images here' : compact ? 'Add more images' : 'Select images'}
                        </p>
                        {!compact && (
                            <p className="text-sm text-gray-600">
                                PNG, JPG, WebP, GIF, SVG, BMP or ICO. Choose as many as you like
                            </p>
                        )}
                    </div>
                    <Button size="lg" className="cursor-pointer" type="button">
                        <Plus className="w-4 h-4 mr-2" weight="duotone" />
                        Choose images
                    </Button>
                </div>
            </div>
        </div>
    );
}
