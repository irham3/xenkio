'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { rgbToHex } from '../lib/color-utils';

// Mobile Safari refuses canvases larger than this.
const MAX_PIXELS = 16_777_216;

export function ImageSampler({ onPick }: { onPick: (hex: string) => void }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [hasImage, setHasImage] = useState(false);

    const loadImage = async (file: File) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        try {
            const bitmap = await createImageBitmap(file);
            const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
            canvas.width = Math.floor(bitmap.width * scale);
            canvas.height = Math.floor(bitmap.height * scale);
            canvas.getContext('2d', { willReadFrequently: true })?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            setHasImage(true);
        } catch {
            toast.error('Could not read that image');
        }
    };

    // shortcut: pointer only; keyboard users have the HEX, RGB and HSL fields.
    const sample = (event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = event.currentTarget;
        const rect = canvas.getBoundingClientRect();
        const x = Math.min(canvas.width - 1, Math.floor(((event.clientX - rect.left) * canvas.width) / rect.width));
        const y = Math.min(canvas.height - 1, Math.floor(((event.clientY - rect.top) * canvas.height) / rect.height));
        const pixel = canvas.getContext('2d')?.getImageData(x, y, 1, 1).data;
        if (!pixel) return;
        if (pixel[3] === 0) {
            toast.info('That pixel is fully transparent');
            return;
        }
        onPick(rgbToHex(pixel[0], pixel[1], pixel[2]));
    };

    return (
        <div className="space-y-2">
            <button type="button" className="btn-secondary" onClick={() => inputRef.current?.click()}>
                {hasImage ? 'Use another image' : 'Pick from an image'}
            </button>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void loadImage(file);
                    e.target.value = '';
                }}
            />
            <canvas
                ref={canvasRef}
                onClick={sample}
                aria-label="Loaded image. Click a pixel to select its color."
                className={cn(
                    'w-full h-auto rounded-lg border border-gray-200 cursor-crosshair',
                    !hasImage && 'hidden',
                )}
            />
            {hasImage && <p className="text-gray-600">Click the image to take a color</p>}
        </div>
    );
}
