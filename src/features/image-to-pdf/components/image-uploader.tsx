'use client';

import { Plus, Image as ImageIcon } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';
import { DropzoneRootProps, DropzoneInputProps } from 'react-dropzone';

interface ImageUploaderProps {
    isDragActive: boolean;
    getRootProps: <T extends DropzoneRootProps>(props?: T) => T;
    getInputProps: <T extends DropzoneInputProps>(props?: T) => T;
    description?: string;
    onDriveFile?: (file: File) => void;
}

export function ImageUploader({
    isDragActive,
    getRootProps,
    getInputProps,
    description,
    onDriveFile,
}: ImageUploaderProps) {
    return (
        <div className="w-full">
            <div
                {...getRootProps()}
                className={cn(
                    'dropzone relative cursor-pointer px-6 py-12',
                    isDragActive && 'border-primary bg-primary-50',
                )}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <ImageIcon className="size-10 text-brand" weight="duotone" aria-hidden="true" />
                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? 'Drop your images here' : 'Select image files'}
                        </p>
                        <p className="text-gray-600">{description || 'or drag and drop JPG, PNG, GIF, BMP or WebP'}</p>
                    </div>
                    <Button size="lg" className="pointer-events-none" type="button">
                        <Plus className="w-4 h-4 mr-2" weight="duotone" />
                        Select images
                    </Button>
                </div>
            </div>
            {onDriveFile && <DriveLinkImport onFile={onDriveFile} />}
        </div>
    );
}
