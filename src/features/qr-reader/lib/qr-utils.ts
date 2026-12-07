import jsQR from 'jsqr';
import { yieldToBrowser } from '@/lib/yield-to-browser';

/* Shape Detection API (Chrome/Edge/Android, Safari 17+). Not in TS lib.dom yet. */
interface DetectedBarcode {
    rawValue: string;
}
interface QrBarcodeDetector {
    detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorConstructor {
    new (options?: { formats: string[] }): QrBarcodeDetector;
    getSupportedFormats(): Promise<string[]>;
}
declare global {
    interface Window {
        BarcodeDetector?: BarcodeDetectorConstructor;
    }
}

let detectorPromise: Promise<QrBarcodeDetector | null> | null = null;

/** Native QR detector when the browser has one, otherwise null (callers fall back to jsQR). */
export function getNativeQrDetector(): Promise<QrBarcodeDetector | null> {
    if (!detectorPromise) {
        const Detector = typeof window === 'undefined' ? undefined : window.BarcodeDetector;
        detectorPromise = Detector
            ? Detector.getSupportedFormats()
                  .then((formats) => (formats.includes('qr_code') ? new Detector({ formats: ['qr_code'] }) : null))
                  .catch(() => null)
            : Promise.resolve(null);
    }
    return detectorPromise;
}

async function detectNative(detector: QrBarcodeDetector | null, source: ImageBitmapSource): Promise<string | null> {
    if (!detector) return null;
    try {
        const [code] = await detector.detect(source);
        return code?.rawValue ?? null;
    } catch {
        return null;
    }
}

/** Draws `source` scaled so its longest side is at most `maxSide` and runs jsQR on it. */
export function decodeWithJsQr(
    source: CanvasImageSource,
    width: number,
    height: number,
    maxSide: number,
    canvas: HTMLCanvasElement = document.createElement('canvas'),
    inversionAttempts: 'attemptBoth' | 'dontInvert' = 'attemptBoth',
): string | null {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(data, canvas.width, canvas.height, { inversionAttempts })?.data ?? null;
}

/** Decodes a frame using the native detector first, then a downscaled jsQR pass. */
export async function decodeFrame(
    detector: QrBarcodeDetector | null,
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
): Promise<string | null> {
    return (
        (await detectNative(detector, video)) ??
        decodeWithJsQr(video, video.videoWidth, video.videoHeight, 640, canvas, 'dontInvert')
    );
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = url;
    });
}

/**
 * Decodes a QR code from an image file. Tries the native detector, then jsQR at a few sizes:
 * huge photos are slow and noisy at full size, and tiny codes need the original pixels.
 */
export async function decodeQrFromImage(file: File, signal?: AbortSignal): Promise<string | null> {
    const url = URL.createObjectURL(file);
    try {
        const img = await loadImage(url);
        const native = await detectNative(await getNativeQrDetector(), img);
        if (native) return native;

        const { naturalWidth: w, naturalHeight: h } = img;
        const canvas = document.createElement('canvas');
        for (const maxSide of [1024, 2048, 512]) {
            // Each pass is heavy on big photos; let the page breathe between them
            await yieldToBrowser();
            signal?.throwIfAborted();
            const data = decodeWithJsQr(img, w, h, maxSide, canvas);
            if (data) return data;
            if (Math.max(w, h) <= maxSide) break;
        }
        return null;
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** True only for http(s) links, so decoded `javascript:` or `data:` payloads are never opened. */
export function isValidUrl(text: string): boolean {
    try {
        const { protocol } = new URL(text);
        return protocol === 'http:' || protocol === 'https:';
    } catch {
        return false;
    }
}
