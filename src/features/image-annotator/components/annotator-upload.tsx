import React from 'react';
import type { DropzoneInputProps, DropzoneRootProps } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Plus, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';

interface AnnotatorUploadProps {
    rootProps: DropzoneRootProps;
    inputProps: DropzoneInputProps;
    isDragActive: boolean;
    onFile: (file: File) => void;
}

export function AnnotatorUpload({ rootProps, inputProps, isDragActive, onFile }: AnnotatorUploadProps) {
    return (
        <div className="w-full max-w-3xl mx-auto">
            <div
                {...rootProps}
                className={cn('dropzone cursor-pointer p-8 sm:p-16', isDragActive && 'border-primary bg-primary-50')}
            >
                <input {...inputProps} aria-label="Upload image" />
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <UploadSimple className="h-8 w-8 text-brand" weight="duotone" />
                    <div className="space-y-2">
                        <p className="text-xl font-semibold text-ink">
                            {isDragActive ? 'Drop your image here' : 'Select an image to annotate'}
                        </p>
                        <p className="text-gray-600 text-sm">
                            Any image file. Press{' '}
                            <kbd className="px-1.5 py-0.5 text-xs bg-gray-100 border border-gray-200 rounded font-mono">
                                Ctrl+V
                            </kbd>{' '}
                            to paste
                        </p>
                    </div>
                    <Button size="lg" className="pointer-events-none">
                        <Plus className="w-4 h-4 mr-2" weight="duotone" />
                        Select image
                    </Button>
                </div>
            </div>
            <DriveLinkImport onFile={onFile} />
        </div>
    );
}
