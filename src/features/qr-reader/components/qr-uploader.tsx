'use client';

import { DriveLinkImport } from '@/components/shared';
import { QrCode } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

interface QrUploaderProps {
    onUpload: (file: File) => void;
    isScanning: boolean;
}

export function QrUploader({ onUpload, isScanning }: QrUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) {
                onUpload(acceptedFiles[0]);
            }
        },
        onDropRejected: () => toast.error('Please choose a PNG, JPG, WEBP, GIF or BMP image.'),
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
        },
        multiple: false,
        disabled: isScanning,
    });

    return (
        <div className="space-y-4">
            <div
                {...getRootProps({ 'aria-label': 'Upload QR code image', 'aria-busy': isScanning })}
                className={cn('dropzone cursor-pointer p-8 sm:p-12', isDragActive && 'border-primary bg-primary-50')}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center space-y-4">
                    <QrCode className="h-8 w-8 text-brand" />
                    <div className="space-y-1">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? 'Drop image here' : 'Upload a QR image'}
                        </p>
                        <p className="text-sm text-gray-600">PNG, JPG, WEBP, GIF or BMP. Drop, click or paste</p>
                    </div>
                </div>
            </div>
            <DriveLinkImport onFile={onUpload} disabled={isScanning} />
        </div>
    );
}
