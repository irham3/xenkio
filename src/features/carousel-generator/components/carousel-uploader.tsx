'use client';

import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { useDropzone } from '@/lib/file-drop';
import { CarouselScene } from './carousel-scene';

interface CarouselUploaderProps {
    onImagesSelected: (files: File[]) => void;
    /** Once there are images, only a small way to add more is left. */
    hasImages: boolean;
}

export function CarouselUploader({ onImagesSelected, hasImages }: CarouselUploaderProps) {
    const dropzone = useDropzone({
        onDrop: (files: File[]) => {
            if (files.length > 0) onImagesSelected(files);
        },
        accept: { 'image/*': [] },
    });

    if (hasImages) return <AddFiles dropzone={dropzone} label="Add more images" inputId="carousel-upload-input" />;

    return (
        <StartSheet
            dropzone={dropzone}
            title="Drop your images here"
            hint="Any picture. Place them across the slides, then save each slide"
            action="Choose images"
            inputId="carousel-upload-input"
            scene={<CarouselScene />}
            onFiles={onImagesSelected}
            sample={{ label: 'Try a NASA photo', files: ['photo'] }}
        />
    );
}
