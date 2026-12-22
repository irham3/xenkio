'use client';

import { DriveLinkImport } from '@/components/shared';
import { Camera } from '@phosphor-icons/react/dist/ssr';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { QrReaderScene } from './qr-reader-scene';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';

interface QrUploaderProps {
    onUpload: (files: File[]) => void;
    /** A smaller drop area once files are already listed. */
    compact?: boolean;
    onCamera: () => void;
}

export function QrUploader({ onUpload, compact = false, onCamera }: QrUploaderProps) {
    const dropzone = useDropzone({
        onDrop: (acceptedFiles) => {
            if (acceptedFiles.length > 0) onUpload(acceptedFiles);
        },
        onDropRejected: () => toast.error('Please choose PNG, JPG, WEBP, GIF or BMP images.'),
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
        },
        multiple: true,
    });

    const camera = (
        <button type="button" onClick={onCamera} className="link-action">
            <Camera aria-hidden="true" weight="bold" className="size-5" />
            Scan with the camera
        </button>
    );

    return compact ? (
        <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
            <AddFiles dropzone={dropzone} label="Add more images" />
            {camera}
            <DriveLinkImport onFile={(file) => onUpload([file])} />
        </div>
    ) : (
        <StartSheet
            dropzone={dropzone}
            title="Drop QR code images here"
            hint="PNG, JPG, WEBP, GIF or BMP. Drop, choose or paste as many as you like"
            action="Choose images"
            onFiles={onUpload}
            scene={<QrReaderScene />}
        >
            {camera}
        </StartSheet>
    );
}
