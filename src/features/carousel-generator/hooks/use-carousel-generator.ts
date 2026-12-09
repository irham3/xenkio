import { useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { CarouselConfig, CarouselImage, INSTAGRAM_SIZES } from '../types';
import { recalculateLayout, renderCarouselSlides, MAX_SLIDES } from '../lib/carousel-utils';
import type { BatchEntry } from '@/lib/batch-download';
import { useLeaveGuard } from '@/lib/leave-guard';
import { runPool } from '@/lib/pool';

const IMAGE_READ_CONCURRENCY = 3;

export type LayerDirection = 'front' | 'back';

// Changing any of these re-runs the automatic layout (grid / panorama)
const LAYOUT_KEYS: (keyof CarouselConfig)[] = ['layout', 'size', 'gap'];

function readImageSize(url: string): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => reject(new Error('Unsupported image'));
        img.src = url;
    });
}

export function useCarouselGenerator() {
    const [slides, setSlides] = useState<BatchEntry[]>([]);
    const [config, setConfig] = useState<CarouselConfig>({
        size: '1080x1080',
        layout: 'grid',
        backgroundColor: '#FFFFFF',
        images: [],
        slideCount: 3,
        gap: 0,
    });
    const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    useLeaveGuard(isExporting);

    // Revoke every image blob URL when the tool unmounts
    const imagesRef = useRef<CarouselImage[]>([]);
    useEffect(() => {
        imagesRef.current = config.images;
    }, [config.images]);
    useEffect(
        () => () => {
            imagesRef.current.forEach((img) => URL.revokeObjectURL(img.url));
        },
        [],
    );

    const handleImagesSelected = useCallback(
        async (files: File[]) => {
            const { height } = INSTAGRAM_SIZES[config.size];

            const results: (CarouselImage | null)[] = files.map(() => null);
            await runPool(
                files.map((file, index) => ({ file, index })),
                IMAGE_READ_CONCURRENCY,
                async ({ file, index }) => {
                    const url = URL.createObjectURL(file);
                    try {
                        const size = await readImageSize(url);
                        results[index] = {
                            id: crypto.randomUUID(),
                            file,
                            url,
                            width: size.width,
                            height: size.height,
                            x: 0,
                            y: height * 0.1,
                            scale: 1,
                            baseScale: (height * 0.8) / size.height,
                            rotation: 0,
                            order: 0,
                        };
                    } catch {
                        URL.revokeObjectURL(url);
                    }
                },
            );

            const newImages = results.filter((img): img is CarouselImage => img !== null);
            const failed = files.length - newImages.length;
            if (failed > 0)
                toast.error(`${failed} file${failed > 1 ? 's' : ''} could not be opened. Use JPG, PNG, WebP or GIF.`);
            if (newImages.length === 0) return;
            if (config.layout === 'grid' && config.images.length + newImages.length > MAX_SLIDES) {
                toast.warning(`Instagram allows ${MAX_SLIDES} slides; extra images are left off the canvas.`);
            }

            setConfig((current) => {
                const updated = {
                    ...current,
                    images: [
                        ...current.images,
                        ...newImages.map((img, i) => ({ ...img, order: current.images.length + i })),
                    ],
                };
                // Panorama only auto-fits the first image, so later additions keep the user's placement
                const relayout =
                    current.layout === 'grid' || (current.layout === 'split' && current.images.length === 0);
                return relayout ? recalculateLayout(updated) : updated;
            });
        },
        [config.size, config.layout, config.images.length],
    );

    const updateConfig = (updates: Partial<CarouselConfig>) => {
        setConfig((current) => {
            const nextConfig = { ...current, ...updates };
            const relayout = LAYOUT_KEYS.some((key) => key in updates && updates[key] !== current[key]);
            return relayout ? recalculateLayout(nextConfig) : nextConfig;
        });
    };

    const updateImage = (imageId: string, updates: Partial<CarouselImage>) => {
        setConfig((current) => ({
            ...current,
            images: current.images.map((img) => (img.id === imageId ? { ...img, ...updates } : img)),
        }));
    };

    const deleteImage = (imageId: string) => {
        const removed = config.images.find((img) => img.id === imageId);
        if (removed) URL.revokeObjectURL(removed.url);
        setConfig((current) => {
            const updated = { ...current, images: current.images.filter((img) => img.id !== imageId) };
            return current.layout === 'grid' ? recalculateLayout(updated) : updated;
        });
        if (selectedImageId === imageId) {
            setSelectedImageId(null);
        }
    };

    const handleLayerChange = (direction: LayerDirection) => {
        if (!selectedImageId) return;

        setConfig((current) => {
            const sorted = [...current.images].sort((a, b) => a.order - b.order);
            const index = sorted.findIndex((img) => img.id === selectedImageId);
            if (index === -1) return current;

            const [img] = sorted.splice(index, 1);
            if (direction === 'front') sorted.push(img);
            else sorted.unshift(img);

            return { ...current, images: sorted.map((item, idx) => ({ ...item, order: idx })) };
        });
    };

    const handleDownload = async () => {
        setIsExporting(true);
        try {
            setSlides(await renderCarouselSlides(config));
            toast.success(`Rendered ${config.slideCount} slides`);
        } catch (error) {
            console.error('Export failed', error);
            toast.error('Export failed. Try fewer or smaller images.');
        } finally {
            setIsExporting(false);
        }
    };

    return {
        config,
        selectedImageId,
        setSelectedImageId,
        isExporting,
        handleImagesSelected,
        updateConfig,
        updateImage,
        deleteImage,
        handleLayerChange,
        handleDownload,
        slides,
        clearSlides: () => setSlides([]),
    };
}
