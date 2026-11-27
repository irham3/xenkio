import { useState, useCallback, useRef, useEffect } from 'react';
import { type Crop, type PixelCrop } from 'react-image-crop';
import { toast } from 'sonner';
import { ResizeConfig, ImageState, DEFAULT_RESIZE_CONFIG } from '../types';
import { useDebounceEffect } from './use-debounce-effect';

const EMPTY_IMAGE: ImageState = {
    src: null,
    originalWidth: 0,
    originalHeight: 0,
    file: null,
    rotation: 0,
};

// Largest canvas side browsers reliably allocate
const MAX_SIDE = 16384;
const clampSide = (n: number) => Math.min(MAX_SIDE, Math.max(1, Math.round(n)));

export function useImageResizer() {
    const [imageState, setImageState] = useState<ImageState>(EMPTY_IMAGE);

    const [config, setConfig] = useState<ResizeConfig>(DEFAULT_RESIZE_CONFIG);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const imgRef = useRef<HTMLImageElement | null>(null);
    const previewUrlRef = useRef<string | null>(null);

    const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
    const [crop, setCrop] = useState<Crop>();

    // Revoke the source object URL when it is replaced or on unmount
    useEffect(() => {
        const src = imageState.src;
        if (!src) return;
        return () => URL.revokeObjectURL(src);
    }, [imageState.src]);

    const handleFileSelect = useCallback((file: File) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            setCrop(undefined);
            setCompletedCrop(undefined);
            setImageState({
                src: url,
                originalWidth: img.naturalWidth,
                originalHeight: img.naturalHeight,
                file,
                rotation: 0,
            });
            setConfig({
                ...DEFAULT_RESIZE_CONFIG,
                // Keep the source format when the browser can encode it
                format: file.type === 'image/jpeg' ? 'jpeg' : file.type === 'image/webp' ? 'webp' : 'png',
                width: img.naturalWidth,
                height: img.naturalHeight,
            });
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            toast.error('Could not read this image');
        };
        img.src = url;
    }, []);

    const updateConfig = useCallback((updates: Partial<ResizeConfig>) => {
        setConfig(prev => {
            const next = { ...prev, ...updates };
            if (updates.width !== undefined) next.width = clampSide(updates.width);
            if (updates.height !== undefined) next.height = clampSide(updates.height);

            // Only auto-calculate if NOT cropping (cropping defines its own aspect ratio)
            // But if we resize the RESULT of the crop, we might want to maintain that new AR.
            // For now, let's keep simple resize logic relative to original if no crop, 
            // or relative to crop if crop exists.

            if (prev.maintainAspectRatio && (updates.width || updates.height)) {
                // If we have a crop, use crop aspect ratio, otherwise image aspect ratio
                const w = completedCrop ? completedCrop.width : imageState.originalWidth;
                const h = completedCrop ? completedCrop.height : imageState.originalHeight;
                const ratio = w / h;

                if (updates.width) {
                    next.height = clampSide(next.width / ratio);
                } else if (updates.height) {
                    next.width = clampSide(next.height * ratio);
                }
            }
            return next;
        });
    }, [imageState.originalWidth, imageState.originalHeight, completedCrop]);

    // A fresh crop (in natural pixels) becomes the new output size
    useDebounceEffect(
        () => {
            if (completedCrop?.width && completedCrop?.height) {
                setConfig(prev => ({
                    ...prev,
                    width: clampSide(completedCrop.width),
                    height: clampSide(completedCrop.height)
                }));
            }
        },
        100,
        [completedCrop],
    );

    // Function to generate the Final Output Blob for download
    const generateFinalImage = useCallback(async () => {
        const img = imgRef.current;
        if (!img) return null;
        if (!img.complete) await img.decode();

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // 1. Determine Source (Cropped area or Full Image); completedCrop is in natural pixels
        const sourceW = completedCrop ? completedCrop.width : imageState.originalWidth;
        const sourceH = completedCrop ? completedCrop.height : imageState.originalHeight;
        const sourceX = completedCrop ? completedCrop.x : 0;
        const sourceY = completedCrop ? completedCrop.y : 0;

        // 2. Determine Destination (Resized Dimensions)
        const destW = config.width || sourceW;
        const destH = config.height || sourceH;

        canvas.width = destW;
        canvas.height = destH;

        // Better quality scaling
        ctx.imageSmoothingQuality = 'high';

        // JPEG has no alpha: fill white so transparent areas do not turn black
        if (config.format === 'jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, destW, destH);
        }

        ctx.drawImage(
            img,
            sourceX, sourceY, sourceW, sourceH, // Source rect
            0, 0, destW, destH // Dest rect
        );

        // 3. Export to Blob
        return new Promise<Blob | null>((resolve) => {
            canvas.toBlob(
                (blob) => resolve(blob),
                `image/${config.format}`,
                config.quality / 100
            );
        });
    }, [config, completedCrop, imageState]);

    // Generate preview when config or crop changes (Live Preview)
    useDebounceEffect(
        async () => {
            // If we are just starting or have no image, skip
            // We also skip if we are strictly just initializing (previewUrl is null)
            // But we want it to generate eventually.
            if (!imageState.src || !imgRef.current) return;

            try {
                const blob = await generateFinalImage();
                if (blob) {
                    const url = URL.createObjectURL(blob);
                    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
                    previewUrlRef.current = url;
                    setPreviewUrl(url);
                }
            } catch (e) {
                console.error("Failed to generate preview", e);
            }
        },
        500,
        [config, completedCrop, imageState.src]
    );

    // Cleanup preview URL on unmount
    useEffect(() => {
        return () => {
            if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        };
    }, []);

    const reset = useCallback(() => {
        setCrop(undefined);
        setCompletedCrop(undefined);
        setConfig({
            ...DEFAULT_RESIZE_CONFIG,
            width: imageState.originalWidth,
            height: imageState.originalHeight,
        });
    }, [imageState.originalWidth, imageState.originalHeight]);

    const clear = useCallback(() => {
        setCrop(undefined);
        setCompletedCrop(undefined);
        setImageState(EMPTY_IMAGE);
        setConfig(DEFAULT_RESIZE_CONFIG);
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
        setPreviewUrl(null);
    }, []);

    return {
        imageState,
        setImageState,
        config,
        setConfig,
        updateConfig,
        handleFileSelect,
        imgRef,
        crop,
        setCrop,
        completedCrop,
        setCompletedCrop,
        generateFinalImage,
        previewUrl,
        reset,
        clear
    };
}


