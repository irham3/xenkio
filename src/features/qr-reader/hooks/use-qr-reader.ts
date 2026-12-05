import { useState, useCallback, useEffect } from 'react';
import { QrReaderResult } from '../types';
import { decodeQrFromImage } from '../lib/qr-utils';

export function useQrReader() {
    const [result, setResult] = useState<QrReaderResult | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // The preview image is an object URL; revoke it once the result is replaced or unmounted.
    const imageUrl = result?.imageUrl;
    useEffect(() => {
        if (!imageUrl) return;
        return () => URL.revokeObjectURL(imageUrl);
    }, [imageUrl]);

    const scanImage = useCallback(async (file: File) => {
        setIsScanning(true);
        setError(null);
        try {
            const data = await decodeQrFromImage(file);
            if (data !== null) {
                setResult({
                    data,
                    type: 'image',
                    timestamp: Date.now(),
                    imageUrl: URL.createObjectURL(file),
                    fileName: file.name,
                    fileSize: file.size,
                });
            } else {
                setError('No QR code found in this image. Try a sharper or closer image.');
            }
        } catch (err) {
            console.error('QR Scan error:', err);
            setError('Failed to process image. Please make sure it is a valid image file.');
        } finally {
            setIsScanning(false);
        }
    }, []);

    const clearResult = useCallback(() => {
        setResult(null);
        setError(null);
    }, []);

    return {
        result,
        isScanning,
        error,
        scanImage,
        clearResult,
        setResult,
    };
}
