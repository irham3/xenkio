'use client';

import { DriveLinkImport } from '@/components/shared';
import { QrCode } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';

interface QrUploaderProps {
    onUpload: (files: File[]) => void;
    /** A smaller drop area once files are already listed. */
    compact?: boolean;
}

export function QrUploader({ onUpload, compact = false }: QrUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) onUpload(acceptedFiles);
        },
        onDropRejected: () => toast.error('Please choose PNG, JPG, WEBP, GIF or BMP images.'),
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
        },
        multiple: true,
    });

    return (
        <div
            {...getRootProps({ 'aria-label': 'Upload QR code images' })}
            className={cn(
                'dropzone cursor-pointer',
                compact ? 'p-5' : 'p-8 sm:p-12',
                isDragActive && 'border-primary bg-primary-50',
            )}
        >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center text-center space-y-4">
                {!compact && <QrCode weight="bold" className="h-8 w-8 text-brand" />}
                <div className="space-y-1">
                    <p className={cn('font-semibold text-ink', compact ? 'text-base' : 'text-lg')}>
                        {isDragActive ? 'Drop images here' : compact ? 'Add more images' : 'Upload QR images'}
                    </p>
                    {!compact && (
                        <p className="text-sm text-gray-600">
                            PNG, JPG, WEBP, GIF or BMP. Drop, click or paste as many as you like
                        </p>
                    )}
                </div>
            </div>
            <DriveLinkImport onFile={(file) => onUpload([file])} />
        </div>
    );
}
