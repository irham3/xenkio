import { useState, useCallback, useEffect, useRef } from 'react';
import { ImageToBase64Result } from '../types';
import { fileToBase64Blob, getImageDimensions } from '../lib/base64-utils';

export function useImageToBase64() {
    const [result, setResult] = useState<ImageToBase64Result | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const previewUrlRef = useRef<string | null>(null);

    const releasePreview = useCallback(() => {
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
    }, []);

    useEffect(() => releasePreview, [releasePreview]);

    const convertImage = useCallback(
        async (file: File) => {
            setIsProcessing(true);
            setError(null);
            releasePreview();

            const previewUrl = URL.createObjectURL(file);
            previewUrlRef.current = previewUrl;
            try {
                const [base64, dimensions] = await Promise.all([
                    fileToBase64Blob(file),
                    getImageDimensions(previewUrl).catch(() => undefined),
                ]);

                setResult({
                    base64,
                    dataUrlPrefix: `data:${file.type};base64,`,
                    previewUrl,
                    fileName: file.name,
                    fileSize: file.size,
                    mimeType: file.type,
                    dimensions,
                });
            } catch (err) {
                console.error('Error converting image to base64:', err);
                releasePreview();
                setError('Failed to convert image. Please try again with a valid image file.');
            } finally {
                setIsProcessing(false);
            }
        },
        [releasePreview],
    );

    const clear = useCallback(() => {
        releasePreview();
        setResult(null);
        setError(null);
    }, [releasePreview]);

    return {
        result,
        isProcessing,
        error,
        convertImage,
        clear,
    };
}
