'use client';

import { UploadSimple, Plus, SpinnerGap } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { DropzoneRootProps, DropzoneInputProps } from '@/lib/file-drop';

interface PdfUploaderProps {
    isDragActive: boolean;
    isLoading: boolean;
    getRootProps: <T extends DropzoneRootProps>(props?: T) => T;
    getInputProps: <T extends DropzoneInputProps>(props?: T) => T;
}

export function PdfUploader({ isDragActive, isLoading, getRootProps, getInputProps }: PdfUploaderProps) {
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
                {isLoading && (
                    <div
                        role="status"
                        className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-2xl bg-surface/90 text-gray-700"
                    >
                        <SpinnerGap weight="bold" className="w-6 h-6 animate-spin text-brand" />
                        Reading PDF...
                    </div>
                )}
                <div className="flex flex-col items-center justify-center text-center gap-4">
                    <UploadSimple className="size-10 text-brand" weight="bold" />
                    <div className="space-y-2">
                        <p className="text-lg font-semibold text-ink">
                            {isDragActive ? 'Drop your PDF here' : 'Select PDF file'}
                        </p>
                        <p className="text-gray-600">or drag and drop one PDF here</p>
                    </div>
                    <Button size="lg" type="button">
                        <Plus className="w-4 h-4 mr-2" weight="bold" />
                        Select PDF file
                    </Button>
                </div>
            </div>
        </div>
    );
}
