'use client';

import { FileArchive } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

interface ZipUploaderProps {
    onUpload: (file: File) => void;
}

export function ZipUploader({ onUpload }: ZipUploaderProps) {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) {
                onUpload(acceptedFiles[0]);
            }
        },
        onDropRejected: () => toast.error('Choose a single .zip file.'),
        accept: {
            'application/zip': ['.zip'],
            'application/x-zip-compressed': ['.zip'],
        },
        multiple: false,
    });

    return (
        <div
            {...getRootProps({ role: 'button', 'aria-label': 'Choose or drop a ZIP file' })}
            className={cn('dropzone cursor-pointer px-6 py-12', isDragActive && 'border-primary bg-primary-50')}
        >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center justify-center text-center gap-4">
                <FileArchive className="size-10 text-primary" weight="duotone" />
                <div className="space-y-2">
                    <h2 className="text-lg font-semibold text-ink">
                        {isDragActive ? 'Drop ZIP file here' : 'Drop a ZIP file or click to browse'}
                    </h2>
                    <p className="text-sm text-gray-600">.zip up to 1 GB, without password protection</p>
                </div>
            </div>
        </div>
    );
}
