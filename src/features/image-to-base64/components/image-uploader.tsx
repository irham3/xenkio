'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { toast } from 'sonner';
import { SUPPORTED_IMAGE_TYPES } from '../constants';
import { ImageToBase64Scene } from './image-to-base64-scene';

interface ImageUploaderProps {
    onUpload: (file: File) => void;
    isProcessing: boolean;
    /** Once a picture is loaded, only the button to swap it is left. */
    loaded?: boolean;
}

export function ImageUploader({ onUpload, isProcessing, loaded }: ImageUploaderProps) {
    const dropzone = useDropzone({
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

    if (loaded) return <AddFiles dropzone={dropzone} label="Choose another image" />;

    return (
        <StartSheet
            dropzone={dropzone}
            title={isProcessing ? 'Reading the image' : 'Drop an image here'}
            hint="PNG, JPG, WebP, GIF, SVG, BMP or ICO"
            action="Choose an image"
            scene={<ImageToBase64Scene />}
            onFiles={([file]) => onUpload(file)}
            sample={{ label: 'Try a NASA photo', files: ['photo'] }}
            disabled={isProcessing}
        />
    );
}
