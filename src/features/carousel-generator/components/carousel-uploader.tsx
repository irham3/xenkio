'use client';

import { useState, useCallback } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { DriveLinkImport } from '@/components/shared';
import { cn } from '@/lib/utils';

interface CarouselUploaderProps {
    onImagesSelected: (files: File[]) => void;
    className?: string;
}

export function CarouselUploader({ onImagesSelected, className }: CarouselUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
            const files = Array.from(e.dataTransfer.files).filter((file) => file.type.startsWith('image/'));
            if (files.length > 0) {
                onImagesSelected(files);
            }
        },
        [onImagesSelected],
    );

    const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.target.files) {
                const files = Array.from(e.target.files).filter((file) => file.type.startsWith('image/'));
                if (files.length > 0) {
                    onImagesSelected(files);
                }
            }
            // Reset input
            e.target.value = '';
        },
        [onImagesSelected],
    );

    return (
        <div className="space-y-3">
            <button
                type="button"
                className={cn(
                    'dropzone group w-full cursor-pointer p-6 text-center focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                    isDragging && 'border-primary bg-primary-50',
                    className,
                )}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('carousel-upload-input')?.click()}
            >
                <input
                    id="carousel-upload-input"
                    type="file"
                    className="hidden"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                />

                <div className="flex flex-col items-center gap-3">
                    <UploadSimple className="h-8 w-8 text-brand" weight="duotone" />
                    <div>
                        <p className="font-semibold text-ink">Upload images</p>
                        <p className="text-sm text-gray-600 mt-1">Drag and drop images, or click to select</p>
                    </div>
                </div>
            </button>
            <DriveLinkImport onFile={(file) => onImagesSelected([file])} />
        </div>
    );
}
