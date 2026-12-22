'use client';

import { toast } from 'sonner';
import { StartSheet } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { ZipScene } from './zip-scene';

export const ZIP_ACCEPT = {
    'application/zip': ['.zip'],
    'application/x-zip-compressed': ['.zip'],
};

interface ZipUploaderProps {
    onUpload: (file: File) => void;
}

export function ZipUploader({ onUpload }: ZipUploaderProps) {
    const upload = ([file]: File[]) => {
        if (file) onUpload(file);
    };
    const dropzone = useDropzone({
        onDrop: upload,
        onDropRejected: () => toast.error('Choose a single .zip file.'),
        accept: ZIP_ACCEPT,
        multiple: false,
    });

    return (
        <StartSheet
            dropzone={dropzone}
            title="Drop a ZIP file here"
            hint=".zip files without password protection"
            action="Choose a ZIP file"
            onFiles={upload}
            sample={{ label: 'Try a sample ZIP', files: ['archive'] }}
            scene={<ZipScene />}
        />
    );
}
